import Dockerode from 'dockerode';
import { CommandRunner } from '../exec';
import * as errors from '../../errors';
import { Container } from '../../models';
import logger from '../../logger';

export interface DockerClientRunner {
  create(): Dockerode;
  close(): void;
  pullImage(imageName: string): Promise<void>;
  pushImage(namespace: string, imageName: string): Promise<void>;
  forcePullImage(namespace: string, imageName: string): Promise<string>;
  deployContainer(docker: Dockerode, container: Container): Promise<void>;
  undeployContainer(docker: Dockerode, containerName: string): Promise<void>;
  listContainers(docker: Dockerode, pattern?: RegExp): Promise<Dockerode.ContainerInfo[]>;
  getContainerLogs(docker: Dockerode, containerName: string): Promise<string>;
  buildImage(tag: string, contextPath: string): Promise<void>;
}

export class DockerClient implements DockerClientRunner {
  private docker: Dockerode;

  constructor(private readonly execSvc: CommandRunner) {
    this.docker = new Dockerode();
  }

  create(): Dockerode {
    return this.docker;
  }

  close(): void {
    // Dockerode doesn't need explicit closing
  }

  async pullImage(imageName: string): Promise<void> {
    await this.execSvc.exec('docker', ['pull', imageName]);
  }

  async pushImage(namespace: string, imageName: string): Promise<void> {
    const finalImageName = `${namespace}/${imageName}`;
    logger.info(`Tagging image ${imageName} as ${finalImageName}`);
    await this.execSvc.exec('docker', ['tag', imageName, finalImageName]);
    logger.info(`Pushing image ${finalImageName} to Docker Hub`);
    await this.execSvc.exec('docker', ['push', finalImageName]);
  }

  async forcePullImage(namespace: string, imageName: string): Promise<string> {
    const finalImageName = `${namespace}/${imageName}`;
    logger.info(`Removing old image ${finalImageName}`);
    await this.execSvc.exec('docker', ['image', 'rm', '--force', finalImageName]);
    logger.info(`Pulling new image ${finalImageName}`);
    await this.execSvc.exec('docker', ['image', 'pull', finalImageName]);
    return finalImageName;
  }

  async deployContainer(docker: Dockerode, container: Container): Promise<void> {
    const { name, config, hostConfig, networkConfig, pullImage } = container;

    if (pullImage) {
      logger.info(`Pulling image: ${config.image}`);
      await this.pullDockerImage(docker, config.image);
    }

    logger.info(`Creating container: ${name}`);

    const createOpts: Dockerode.ContainerCreateOptions = {
      name,
      Image: config.image,
      Hostname: config.hostname,
      Env: config.env,
      ExposedPorts: config.exposedPorts as { [port: string]: Record<string, never> },
      Cmd: config.cmd,
      Labels: config.labels,
      HostConfig: {
        Binds: hostConfig.binds,
        PortBindings: hostConfig.portBindings as { [port: string]: Array<{ HostIp?: string; HostPort?: string }> },
        NetworkMode: hostConfig.networkMode,
        RestartPolicy: hostConfig.restartPolicy ? { Name: hostConfig.restartPolicy.name, MaximumRetryCount: hostConfig.restartPolicy.maximumRetryCount } as Dockerode.HostRestartPolicy : undefined,
        ExtraHosts: hostConfig.extraHosts,
        NanoCpus: hostConfig.resources?.cpuCount
          ? hostConfig.resources.cpuCount * 1e9
          : undefined,
        MemoryReservation: hostConfig.resources?.memoryReservation,
        Memory: hostConfig.resources?.memory,
        MemorySwap: hostConfig.resources?.memorySwap,
        OomKillDisable: hostConfig.resources?.oomKillDisable,
      },
      NetworkingConfig: networkConfig as Dockerode.EndpointsConfig,
    };

    const existing = await this.findContainer(docker, name);
    if (existing) {
      logger.info(`Container ${name} already exists, removing it`);
      await this.removeContainer(docker, existing.Id);
    }

    const dockerContainer = await docker.createContainer(createOpts);
    await dockerContainer.start();
    logger.info(`Container ${name} started`);
  }

  async undeployContainer(docker: Dockerode, containerName: string): Promise<void> {
    const containers = await docker.listContainers({ all: true, filters: { name: [containerName] } });
    for (const info of containers) {
      const c = docker.getContainer(info.Id);
      if (info.State === 'running') {
        await c.stop();
      }
      await c.remove({ force: true });
      logger.info(`Removed container: ${containerName}`);
    }
  }

  async listContainers(docker: Dockerode, pattern?: RegExp): Promise<Dockerode.ContainerInfo[]> {
    const containers = await docker.listContainers({ all: true });
    if (!pattern) return containers;
    return containers.filter((c) => c.Names.some((n) => pattern.test(n.replace(/^\//, ''))));
  }

  async getContainerLogs(docker: Dockerode, containerName: string): Promise<string> {
    const containers = await docker.listContainers({
      all: true,
      filters: { name: [containerName] },
    });
    if (containers.length === 0) return '';

    const container = docker.getContainer(containers[0].Id);
    const logs = await container.logs({
      stdout: true,
      stderr: true,
      follow: false,
    });

    return logs.toString();
  }

  async buildImage(tag: string, contextPath: string): Promise<void> {
    await this.execSvc.exec('docker', ['build', '-t', tag, contextPath]);
  }

  private async pullDockerImage(docker: Dockerode, image: string): Promise<void> {
    return new Promise((resolve, reject) => {
      docker.pull(image, (err: Error | null, stream: NodeJS.ReadableStream) => {
        if (err) return reject(errors.modulePullFailed(image, err));
        docker.modem.followProgress(stream, (err2) => {
          if (err2) reject(errors.modulePullFailed(image, err2));
          else resolve();
        });
      });
    });
  }

  private async findContainer(
    docker: Dockerode,
    name: string,
  ): Promise<Dockerode.ContainerInfo | undefined> {
    const all = await docker.listContainers({ all: true, filters: { name: [name] } });
    return all.find((c) => c.Names.includes(`/${name}`));
  }

  private async removeContainer(docker: Dockerode, id: string): Promise<void> {
    const c = docker.getContainer(id);
    try {
      await c.stop();
    } catch (_) {
      // already stopped
    }
    await c.remove({ force: true });
  }
}

import { spawn, SpawnOptions } from 'child_process';

export interface CommandRunner {
  exec(cmd: string, args: string[], options?: SpawnOptions): Promise<void>;
  execReturnOutput(cmd: string, args: string[], options?: SpawnOptions): Promise<{ stdout: string; stderr: string }>;
  execFromDir(cmd: string, args: string[], workDir: string): Promise<void>;
}

export class ExecSvc implements CommandRunner {
  async exec(cmd: string, args: string[], options: SpawnOptions = {}): Promise<void> {
    return new Promise((resolve, reject) => {
      const child = spawn(cmd, args, {
        stdio: 'inherit',
        ...options,
      });
      child.on('close', (code) => {
        if (code === 0) resolve();
        else reject(new Error(`Command '${cmd} ${args.join(' ')}' exited with code ${code}`));
      });
      child.on('error', reject);
    });
  }

  async execReturnOutput(
    cmd: string,
    args: string[],
    options: SpawnOptions = {},
  ): Promise<{ stdout: string; stderr: string }> {
    return new Promise((resolve, reject) => {
      let stdout = '';
      let stderr = '';
      const child = spawn(cmd, args, { ...options });
      child.stdout?.on('data', (data: Buffer) => { stdout += data.toString(); });
      child.stderr?.on('data', (data: Buffer) => { stderr += data.toString(); });
      child.on('close', (code) => {
        if (code === 0) resolve({ stdout, stderr });
        else reject(new Error(`Command '${cmd}' exited with code ${code}\nStderr: ${stderr}`));
      });
      child.on('error', reject);
    });
  }

  async execFromDir(cmd: string, args: string[], workDir: string): Promise<void> {
    return this.exec(cmd, args, { cwd: workDir });
  }
}

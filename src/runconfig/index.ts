import { Action } from '../action';
import { HTTPClient, HTTPClientRunner } from '../clients/http';
import { DockerClient, DockerClientRunner } from '../clients/docker';
import { VaultClient, VaultClientRunner } from '../clients/vault';
import { GitClient, GitClientRunner } from '../clients/git';
import { ExecSvc, CommandRunner } from '../clients/exec';
import { AWSService } from '../services/aws';
import { RegistryService, RegistryProcessor } from '../services/registry';
import { ModuleEnvService, ModuleEnvProcessor } from '../services/moduleEnv';
import { ModulePropsService, ModulePropsProcessor } from '../services/moduleProps';
import { ModuleService, ModuleProcessor } from '../services/module';
import { ManagementService, ManagementProcessor } from '../services/management';
import { TenantService, TenantProcessor } from '../services/tenant';
import { UserService, UserProcessor } from '../services/user';
import { ConsortiumService, ConsortiumProcessor } from '../services/consortium';
import { KeycloakService, KeycloakProcessor } from '../services/keycloak';
import { KongService, KongProcessor } from '../services/kong';
import { KafkaService, KafkaProcessor } from '../services/kafka';
import { SearchService, SearchProcessor } from '../services/search';
import { UIService, UIProcessor } from '../services/ui';
import { InterceptModuleService, InterceptModuleProcessor } from '../services/intercept';
import { UpgradeModuleService, UpgradeModuleProcessor } from '../services/upgrade';
import * as errors from '../errors';

export interface Infrastructure {
  action: Action;
  execSvc: CommandRunner;
  gitClient: GitClientRunner;
  httpClient: HTTPClientRunner;
  dockerClient: DockerClientRunner;
  vaultClient: VaultClientRunner;
}

export interface Services {
  awsSvc: AWSService;
  kafkaSvc: KafkaProcessor;
  keycloakSvc: KeycloakProcessor;
  kongSvc: KongProcessor;
  registrySvc: RegistryProcessor;
  moduleProps: ModulePropsProcessor;
  moduleEnv: ModuleEnvProcessor;
  moduleSvc: ModuleProcessor;
  managementSvc: ManagementProcessor;
  tenantSvc: TenantProcessor;
  userSvc: UserProcessor;
  consortiumSvc: ConsortiumProcessor;
  uiSvc: UIProcessor;
  searchSvc: SearchProcessor;
  interceptModuleSvc: InterceptModuleProcessor;
  upgradeModuleSvc: UpgradeModuleProcessor;
}

export class RunConfig {
  readonly infrastructure: Infrastructure;
  readonly services: Services;

  constructor(infrastructure: Infrastructure, services: Services) {
    this.infrastructure = infrastructure;
    this.services = services;
  }

  get action(): Action { return this.infrastructure.action; }
  get httpClient(): HTTPClientRunner { return this.infrastructure.httpClient; }
  get dockerClient(): DockerClientRunner { return this.infrastructure.dockerClient; }
  get vaultClient(): VaultClientRunner { return this.infrastructure.vaultClient; }
  get execSvc(): CommandRunner { return this.infrastructure.execSvc; }
  get gitClient(): GitClientRunner { return this.infrastructure.gitClient; }

  get moduleSvc(): ModuleProcessor { return this.services.moduleSvc; }
  get keycloakSvc(): KeycloakProcessor { return this.services.keycloakSvc; }
  get kongSvc(): KongProcessor { return this.services.kongSvc; }
  get kafkaSvc(): KafkaProcessor { return this.services.kafkaSvc; }
  get managementSvc(): ManagementProcessor { return this.services.managementSvc; }
  get tenantSvc(): TenantProcessor { return this.services.tenantSvc; }
  get userSvc(): UserProcessor { return this.services.userSvc; }
  get consortiumSvc(): ConsortiumProcessor { return this.services.consortiumSvc; }
  get uiSvc(): UIProcessor { return this.services.uiSvc; }
  get searchSvc(): SearchProcessor { return this.services.searchSvc; }
  get registrySvc(): RegistryProcessor { return this.services.registrySvc; }
  get interceptModuleSvc(): InterceptModuleProcessor { return this.services.interceptModuleSvc; }
  get upgradeModuleSvc(): UpgradeModuleProcessor { return this.services.upgradeModuleSvc; }
}

export function createRunConfig(action: Action): RunConfig {
  if (!action) throw errors.actionNil();

  const execSvc = new ExecSvc();
  const gitClient = new GitClient();
  const httpClient = new HTTPClient();
  const dockerClient = new DockerClient(execSvc);
  const vaultClient = new VaultClient(httpClient);
  const awsSvc = new AWSService();
  const registrySvc = new RegistryService(action, httpClient, awsSvc);
  const moduleEnv = new ModuleEnvService(action);
  const moduleProps = new ModulePropsService(action);
  const moduleSvc = new ModuleService(action, httpClient, dockerClient, registrySvc);
  const userSvc = new UserService(action, httpClient);
  const tenantSvc = new TenantService(action);
  const consortiumSvc = new ConsortiumService(action, httpClient, userSvc);
  const managementSvc = new ManagementService(action, httpClient, tenantSvc);
  const keycloakSvc = new KeycloakService(action, httpClient, vaultClient, managementSvc);
  const kongSvc = new KongService(action, httpClient);
  const kafkaSvc = new KafkaService(action, execSvc);
  const searchSvc = new SearchService(action, httpClient);
  const uiSvc = new UIService(action, execSvc, gitClient, dockerClient, tenantSvc);
  const interceptModuleSvc = new InterceptModuleService(action, moduleSvc, managementSvc);
  const upgradeModuleSvc = new UpgradeModuleService(action, execSvc, moduleSvc, managementSvc);

  const infrastructure: Infrastructure = {
    action,
    execSvc,
    gitClient,
    httpClient,
    dockerClient,
    vaultClient,
  };

  const services: Services = {
    awsSvc,
    kafkaSvc,
    keycloakSvc,
    kongSvc,
    registrySvc,
    moduleProps,
    moduleEnv,
    moduleSvc,
    managementSvc,
    tenantSvc,
    userSvc,
    consortiumSvc,
    uiSvc,
    searchSvc,
    interceptModuleSvc,
    upgradeModuleSvc,
  };

  return new RunConfig(infrastructure, services);
}

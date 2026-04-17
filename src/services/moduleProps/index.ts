import { Action } from '../../action';
import * as fields from '../../fields';
import { getMap, getString, getBool, getIntPtr } from '../../helpers';
import { BackendModule, BackendModuleProperties } from '../../models';
import { createPortBindings, createExposedPorts, createResources } from '../../helpers';

export interface ModulePropsProcessor {
  buildBackendModule(props: BackendModuleProperties, reservedPorts: number[]): BackendModule;
}

export class ModulePropsService implements ModulePropsProcessor {
  constructor(private readonly action: Action) {}

  buildBackendModule(props: BackendModuleProperties, reservedPorts: number[]): BackendModule {
    const { deployModule, deploySidecar = true, name, version, port = 0, privatePort = 8081 } = props;

    let moduleExposedDebugPort = 0;
    let sidecarExposedServerPort = 0;
    let sidecarExposedDebugPort = 0;

    if (deployModule) {
      [moduleExposedDebugPort, sidecarExposedServerPort, sidecarExposedDebugPort] = reservedPorts;
    }

    return {
      deployModule,
      useVault: props.useVault,
      useOkapiURL: props.useOkapiURL,
      disableSystemUser: props.disableSystemUser,
      localDescriptorPath: props.localDescriptorPath,
      moduleName: name,
      moduleVersion: version,
      moduleExposedServerPort: port,
      moduleExposedDebugPort,
      moduleExposedPorts: createExposedPorts(privatePort),
      modulePortBindings: createPortBindings(port, moduleExposedDebugPort, privatePort),
      moduleEnv: props.env,
      sidecarEnv: props.sidecarEnv,
      moduleResources: createResources(true, props.resources),
      moduleVolumes: props.volumes,
      deploySidecar,
      sidecarExposedServerPort,
      sidecarExposedDebugPort,
      sidecarExposedPorts: createExposedPorts(privatePort),
      sidecarPortBindings: createPortBindings(
        sidecarExposedServerPort,
        sidecarExposedDebugPort,
        privatePort,
      ),
      privatePort,
    };
  }
}

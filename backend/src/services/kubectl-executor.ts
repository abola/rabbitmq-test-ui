import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { config } from '../config.js';

const execFileAsync = promisify(execFile);

// Validate plugin names by format only — must match rabbitmq plugin naming convention
// This avoids maintaining a static whitelist that misses valid plugins like rabbitmq_amqp1_0
const PLUGIN_NAME_REGEX = /^rabbitmq_[a-z0-9_]+$/;

export interface PluginInfo {
  name: string;
  version: string;
  enabled: boolean;
  running: boolean;
}

export class KubectlExecutor {
  private namespace: string;
  private podLabel: string;
  private container: string;

  constructor() {
    this.namespace = config.kubectl.namespace;
    this.podLabel = config.kubectl.podLabel;
    this.container = config.kubectl.container;
  }

  private async getPodName(): Promise<string> {
    const { stdout } = await execFileAsync('wsl', [
      '-d', 'Ubuntu-20.04', '--',
      'sudo', 'kubectl', 'get', 'pods',
      '-n', this.namespace,
      '-l', this.podLabel,
      '-o', 'jsonpath={.items[0].metadata.name}',
    ], { timeout: 10000 });
    const podName = stdout.trim();
    if (!podName) throw new Error('No RabbitMQ pod found');
    return podName;
  }

  private async execInPod(command: string[]): Promise<string> {
    const podName = await this.getPodName();
    const { stdout } = await execFileAsync('wsl', [
      '-d', 'Ubuntu-20.04', '--',
      'sudo', 'kubectl', 'exec',
      '-n', this.namespace,
      podName,
      '-c', this.container,
      '--',
      ...command,
    ], { timeout: 30000 });
    return stdout;
  }

  validatePluginName(name: string): boolean {
    return PLUGIN_NAME_REGEX.test(name);
  }

  async listPlugins(): Promise<PluginInfo[]> {
    const output = await this.execInPod(['rabbitmq-plugins', 'list']);
    return this.parsePluginList(output);
  }

  async enablePlugin(name: string): Promise<string> {
    if (!this.validatePluginName(name)) {
      throw new Error(`Invalid or disallowed plugin name: ${name}`);
    }
    return this.execInPod(['rabbitmq-plugins', 'enable', name]);
  }

  async disablePlugin(name: string): Promise<string> {
    if (!this.validatePluginName(name)) {
      throw new Error(`Invalid or disallowed plugin name: ${name}`);
    }
    return this.execInPod(['rabbitmq-plugins', 'disable', name]);
  }

  private parsePluginList(output: string): PluginInfo[] {
    const plugins: PluginInfo[] = [];
    const lines = output.split('\n');

    for (const line of lines) {
      // Format: [E*] plugin_name  version
      // [E*] = explicitly enabled + running
      // [e*] = implicitly enabled + running
      // [E ] = explicitly enabled, not running
      // [  ] = not enabled
      const match = line.match(/^\[([Ee ])([* ])\]\s+(\S+)\s+(\S+)?/);
      if (match) {
        const [, enabledFlag, runningFlag, name, version] = match;
        plugins.push({
          name,
          version: version || '',
          enabled: enabledFlag === 'E' || enabledFlag === 'e',
          running: runningFlag === '*',
        });
      }
    }

    return plugins;
  }
}

export const kubectlExecutor = new KubectlExecutor();

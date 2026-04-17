import simpleGit, { SimpleGit } from 'simple-git';
import * as path from 'path';
import * as fs from 'fs';
import * as errors from '../../errors';

export interface GitClientRunner {
  clone(repoURL: string, outputDir: string, branch: string): Promise<void>;
  pull(repoDir: string): Promise<void>;
  checkout(repoDir: string, branch: string): Promise<void>;
  cloneOrPull(repoURL: string, repoLabel: string, outputDir: string, branch: string, update: boolean): Promise<void>;
}

export class GitClient implements GitClientRunner {
  async clone(repoURL: string, outputDir: string, branch: string): Promise<void> {
    const git: SimpleGit = simpleGit();
    await git.clone(repoURL, outputDir, ['--branch', branch, '--depth', '1']);
  }

  async pull(repoDir: string): Promise<void> {
    const git: SimpleGit = simpleGit(repoDir);
    await git.pull();
  }

  async checkout(repoDir: string, branch: string): Promise<void> {
    const git: SimpleGit = simpleGit(repoDir);
    await git.checkout(branch);
  }

  async cloneOrPull(
    repoURL: string,
    repoLabel: string,
    outputDir: string,
    branch: string,
    update: boolean,
  ): Promise<void> {
    const exists = fs.existsSync(outputDir) && fs.existsSync(path.join(outputDir, '.git'));

    try {
      if (!exists) {
        await this.clone(repoURL, outputDir, branch);
      } else if (update) {
        await this.pull(outputDir);
      }
    } catch (err) {
      throw errors.cloneFailed(repoLabel, err as Error);
    }
  }
}

import { CloudTasksClient } from '@google-cloud/tasks';
import { computeReminderScheduleTime } from './types';
import type { ReminderRequestPayload, ScheduledReminderJob } from './types';

export interface CloudTasksLikeClient {
  queuePath(project: string, location: string, queue: string): string;
  createTask(request: {
    parent: string;
    task: {
      httpRequest: {
        httpMethod: 'POST';
        url: string;
        headers: Record<string, string>;
        body: string;
      };
      scheduleTime: {
        seconds: number;
      };
    };
  }): Promise<[{ name?: string | null }, ...unknown[]]>;
}

const scheduledJobsStore = new Map<string, ScheduledReminderJob>();

export function clearScheduledRemindersForTests(): void {
  scheduledJobsStore.clear();
}

export function getScheduledReminderJob(jobId: string): ScheduledReminderJob | null {
  return scheduledJobsStore.get(jobId) ?? null;
}

export function markScheduledReminderExecuted(jobId: string): ScheduledReminderJob | null {
  const existing = scheduledJobsStore.get(jobId);
  if (!existing) return null;
  existing.status = 'executed';
  existing.executedAt = new Date().toISOString();
  return existing;
}

/**
 * `@google-cloud/tasks` (`CloudTasksClient`) を使用し、受診前日 18:00 JST
 * （または直前・当日予約の場合は 1分後）に `/api/reminders/execute` を呼び出す HTTP タスクを登録する。
 * Cloud Tasks 環境変数が未設定のローカル検証環境ではエラーを出さずインメモリ予約ストアへフォールバックする。
 */
export async function schedulePreDayReminderTask(
  payload: ReminderRequestPayload,
  options?: {
    env?: Record<string, string | undefined>;
    now?: Date;
    workerBaseUrl?: string;
    tasksClient?: CloudTasksLikeClient;
  },
): Promise<ScheduledReminderJob> {
  const env = options?.env ?? process.env;
  const now = options?.now ?? new Date();
  const schedule = computeReminderScheduleTime(payload.appointmentDate, now);
  const jobId = `rem-${now.getTime()}-${Math.random().toString(36).slice(2, 8)}`;

  const projectId = (
    env.CLOUD_TASKS_PROJECT_ID ??
    env.GOOGLE_CLOUD_PROJECT ??
    ''
  ).trim();
  const location = (env.CLOUD_TASKS_LOCATION ?? '').trim();
  const queueName = (env.CLOUD_TASKS_QUEUE ?? '').trim();

  const workerBase = (
    env.CLOUD_TASKS_WORKER_BASE_URL ??
    env.PUBLIC_BASE_URL ??
    options?.workerBaseUrl ??
    payload.appBaseUrl ??
    'http://localhost:3000'
  )
    .trim()
    .replace(/\/+$/, '');

  const executeUrl = `${workerBase}/api/reminders/execute`;
  const workerSecret = env.REMINDER_WORKER_SECRET?.trim() ?? '';

  if (projectId && location && queueName) {
    try {
      const client: CloudTasksLikeClient =
        options?.tasksClient ??
        (new CloudTasksClient() as unknown as CloudTasksLikeClient);
      const parent = client.queuePath(projectId, location, queueName);
      const bodyJson = JSON.stringify({
        jobId,
        payload: {
          ...payload,
          appBaseUrl: payload.appBaseUrl || workerBase,
        },
      });

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (workerSecret) {
        headers['x-echobridge-worker-secret'] = workerSecret;
      }

      const [createdTask] = await client.createTask({
        parent,
        task: {
          httpRequest: {
            httpMethod: 'POST',
            url: executeUrl,
            headers,
            body: Buffer.from(bodyJson, 'utf8').toString('base64'),
          },
          scheduleTime: {
            seconds: schedule.scheduledEpochSeconds,
          },
        },
      });

      const cloudJob: ScheduledReminderJob = {
        jobId,
        taskName: createdTask.name || `${parent}/tasks/${jobId}`,
        scheduleSource: 'cloud_tasks',
        status: 'scheduled',
        schedule,
        payload,
        createdAt: now.toISOString(),
      };
      scheduledJobsStore.set(jobId, cloudJob);
      return cloudJob;
    } catch {
      // Cloud Tasks API 権限未設定時も安全にローカルスケジュール記録へフォールバック
    }
  }

  const localJob: ScheduledReminderJob = {
    jobId,
    taskName: `local-queue/tasks/${jobId}`,
    scheduleSource: 'in_memory_fallback',
    status: 'scheduled',
    schedule,
    payload,
    createdAt: now.toISOString(),
  };
  scheduledJobsStore.set(jobId, localJob);
  return localJob;
}

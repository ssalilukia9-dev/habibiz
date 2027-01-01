package com.habibisanctuary.app;

import android.app.job.JobParameters;
import android.app.job.JobService;

/**
 * Periodic Android JobService that wakes cleanly after Doze or process kills
 * to fetch unread push alerts (chat messages, requests, community updates)
 * and keep the instant SSE stream alive when permitted.
 */
public class SanctuaryPushJobService extends JobService {

    @Override
    public boolean onStartJob(final JobParameters params) {
        if (!SanctuaryPushSyncManager.isConfigured(getApplicationContext())) {
            return false;
        }
        new Thread(() -> {
            try {
                SanctuaryPushSyncManager.fetchPendingOnce(getApplicationContext());
                SanctuaryPushSyncManager.startStreamIfConfigured(getApplicationContext());
            } finally {
                jobFinished(params, false);
            }
        }, "HabibiPushJob").start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters params) {
        return true;
    }
}

package vn.napdot.app;

import android.content.Context;
import androidx.annotation.NonNull;
import androidx.work.Worker;
import androidx.work.WorkerParameters;

public class StepWorker extends Worker {
    public StepWorker(@NonNull Context ctx, @NonNull WorkerParameters p) { super(ctx, p); }

    @NonNull @Override
    public Result doWork() {
        if (StepReader.enabled(getApplicationContext())) StepReader.readOnce(getApplicationContext(), 8000);
        return Result.success();
    }
}

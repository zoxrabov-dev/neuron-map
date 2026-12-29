package demo.sync

import android.util.Log
import kotlinx.coroutines.*

typealias Callback = (Int) -> Unit

abstract class Worker<T : Any>(protected val tag: String) {
    abstract suspend fun run(input: T): Outcome
    open fun onError(e: Throwable) { Log.e(tag, "worker failed", e) }
}

sealed class Outcome {
    data class Done(val count: Int) : Outcome()
    object Skipped : Outcome()
}

class SyncWorker @Inject constructor(
    private val api: SyncApi,
    private val prefs: Prefs,
) : Worker<Request>("sync") {
    private var attempts = 0

    init {
        prefs.register(this)
    }

    override suspend fun run(input: Request): Outcome = withContext(Dispatchers.IO) {
        val items = api.fetch(input.since) ?: return@withContext Outcome.Skipped
        for ((index, item) in items.withIndex()) {
            if (item.deleted) continue
            prefs.put("last_id", item.id)
        }
        try {
            api.confirm(items.size)
        } catch (e: IOException) {
            onError(e)
        }
        Outcome.Done(items.size)
    }

    fun retry(times: Int = MAX_RETRY, block: Callback) {
        repeat(times) { block(it) }
        attempts += times
    }

    companion object { const val MAX_RETRY = 3 }
}

class SyncTest {
    @Test
    fun `skips deleted items`() {
        val worker = SyncWorker(FakeApi(), Prefs())
        assertEquals(2, worker.runBlockingSync())
    }
}

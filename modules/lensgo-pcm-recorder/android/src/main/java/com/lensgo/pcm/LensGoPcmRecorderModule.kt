package com.lensgo.pcm

import android.Manifest
import android.content.pm.PackageManager
import android.media.AudioFormat
import android.media.AudioRecord
import android.media.MediaRecorder
import android.net.Uri
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.io.FileOutputStream
import kotlin.math.log10
import kotlin.math.max

/** Microphone capture for read-aloud scoring only. The file is raw little-endian s16 PCM. */
class LensGoPcmRecorderModule : Module() {
  private val lock = Any()
  private val operationLock = Any()
  private var recorder: AudioRecord? = null
  private var worker: Thread? = null
  private var outputFile: File? = null
  @Volatile private var recording = false
  @Volatile private var latestDbfs: Double? = null
  @Volatile private var bytesWritten = 0L
  @Volatile private var captureError: String? = null

  override fun definition() = ModuleDefinition {
    Name("LensGoPcmRecorder")

    AsyncFunction("start") { startCapture() }
    AsyncFunction("stop") { discard: Boolean -> stopCapture(discard) }
    Function("getStatus") {
      mapOf(
        "isRecording" to recording,
        "meteringAvailable" to (latestDbfs != null),
        "meteringDbfs" to latestDbfs,
        "bytesWritten" to bytesWritten,
        "error" to captureError
      )
    }

    OnDestroy { stopCapture(true) }
  }

  private fun startCapture(): String = synchronized(operationLock) {
    stopCapture(true)
    val context = appContext.reactContext ?: error("React context unavailable")
    if (context.checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
      error("Microphone permission denied")
    }
    val minBytes = AudioRecord.getMinBufferSize(SAMPLE_RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT)
    if (minBytes <= 0) error("16 kHz PCM microphone format unavailable: $minBytes")
    val record = AudioRecord(
      MediaRecorder.AudioSource.MIC,
      SAMPLE_RATE,
      AudioFormat.CHANNEL_IN_MONO,
      AudioFormat.ENCODING_PCM_16BIT,
      max(minBytes * 2, 4096)
    )
    if (record.state != AudioRecord.STATE_INITIALIZED) {
      record.release()
      error("PCM microphone initialization failed")
    }
    val file = File.createTempFile("lensgo-practice-", ".pcm", context.cacheDir)
    val stream = try { FileOutputStream(file) } catch (cause: Throwable) {
      record.release()
      file.delete()
      throw cause
    }
    try {
      record.startRecording()
      if (record.recordingState != AudioRecord.RECORDSTATE_RECORDING) error("PCM microphone did not start")
    } catch (cause: Throwable) {
      stream.close()
      record.release()
      file.delete()
      throw cause
    }
    synchronized(lock) {
      recorder = record
      outputFile = file
      bytesWritten = 0
      latestDbfs = null
      captureError = null
      recording = true
      worker = Thread({ captureLoop(record, stream) }, "LensGoPcmRecorder").also { it.start() }
    }
    Uri.fromFile(file).toString()
  }

  private fun captureLoop(record: AudioRecord, stream: FileOutputStream) {
    val buffer = ByteArray(3200) // 100 ms at 16 kHz, mono, s16le
    try {
      while (recording) {
        val count = record.read(buffer, 0, buffer.size, AudioRecord.READ_NON_BLOCKING)
        if (count < 0) {
          if (recording) captureError = "AudioRecord read failed: $count"
          break
        }
        if (count == 0) {
          Thread.sleep(10)
          continue
        }
        stream.write(buffer, 0, count)
        bytesWritten += count
        var peak = 0
        var index = 0
        while (index + 1 < count) {
          val sample = ((buffer[index].toInt() and 0xff) or (buffer[index + 1].toInt() shl 8)).toShort().toInt()
          peak = max(peak, kotlin.math.abs(sample))
          index += 2
        }
        latestDbfs = if (peak == 0) -160.0 else 20.0 * log10(peak.toDouble() / 32768.0)
      }
    } catch (cause: Throwable) {
      if (recording) captureError = cause.message ?: cause.javaClass.simpleName
    } finally {
      recording = false
      try { stream.flush() } catch (_: Throwable) {}
      try { stream.close() } catch (_: Throwable) {}
    }
  }

  private fun stopCapture(discard: Boolean): Map<String, Any?> = synchronized(operationLock) {
    val record: AudioRecord?
    val captureThread: Thread?
    val file: File?
    synchronized(lock) {
      recording = false
      record = recorder
      captureThread = worker
      file = outputFile
      recorder = null
      worker = null
      outputFile = null
    }
    try { if (record?.recordingState == AudioRecord.RECORDSTATE_RECORDING) record.stop() } catch (_: Throwable) {}
    if (captureThread != null && captureThread !== Thread.currentThread()) captureThread.join()
    record?.release()
    val error = captureError
    val bytes = bytesWritten
    val complete = captureThread?.isAlive != true && error == null && bytes > 0
    if (discard || !complete) file?.delete()
    if (!discard && !complete) throw IllegalStateException(error ?: "PCM recording did not complete")
    mapOf(
      "uri" to (if (!discard && complete && file != null) Uri.fromFile(file).toString() else null),
      "bytesWritten" to bytes,
      "sampleRate" to SAMPLE_RATE,
      "channels" to 1,
      "bitsPerSample" to 16
    )
  }

  companion object {
    private const val SAMPLE_RATE = 16000
  }
}

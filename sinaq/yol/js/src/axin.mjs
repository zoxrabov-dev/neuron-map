import { parentPort, workerData } from 'node:worker_threads';
import { cem } from './hesab.mjs';
parentPort.postMessage(cem(workerData));

import {type RefObject, useEffect, useRef} from "react";
import {prepareZXingModule, readBarcodes, type ReaderOptions} from "zxing-wasm/reader";
import wasmUrl from "zxing-wasm/reader/zxing_reader.wasm?url";

export type ScanResult = {
    kind: 'qr' | 'datamatrix';
    text: string;
};

export type ScanHint = 'slow' | 'unreadable';

type UseBarcodeScannerProps = {
    onDecode: (result: ScanResult) => void;
    onHint?: (hint: ScanHint) => void;
    videoRef: RefObject<HTMLVideoElement | null>;
    active: boolean;
};

const SLOW_SCAN_MS = 10_000;
const UNREADABLE_FRAMES = 3;

prepareZXingModule({
    overrides: {
        locateFile: (path: string, prefix: string) => path.endsWith('.wasm') ? wasmUrl : prefix + path,
    },
});

const readerOptions: ReaderOptions = {
    formats: ['QRCode', 'DataMatrix'],
    tryHarder: true,
    maxNumberOfSymbols: 2,
    returnErrors: true,
};

export function useBarcodeScanner({onDecode, onHint, videoRef, active}: UseBarcodeScannerProps) {
    const animationFrameRef = useRef<number|null>(null);
    const canvasRef = useRef<HTMLCanvasElement|null>(null);

    useEffect(() => {
        if (!active) return;
        if (!canvasRef.current) {
            canvasRef.current = document.createElement('canvas');
        }
        const video = videoRef.current;
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });

        if (!ctx || !video) return;

        let stopped = false;
        let looping = false;
        let unreadableFrames = 0;
        let hinted: ScanHint | null = null;
        const startedAt = performance.now();

        const hint = (next: ScanHint) => {
            if (hinted === next || hinted === 'unreadable') return;
            hinted = next;
            onHint?.(next);
        };

        const scheduleNext = () => {
            if (stopped) return;
            animationFrameRef.current = requestAnimationFrame(processFrame);
        };

        const processFrame = async () => {
            animationFrameRef.current = null;
            if (video.readyState >= video.HAVE_CURRENT_DATA && !video.paused && !video.ended) {
                if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
                    canvas.width = video.videoWidth;
                    canvas.height = video.videoHeight;
                }

                ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

                try {
                    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                    const results = await readBarcodes(imageData, readerOptions);
                    if (stopped) return;

                    const result = results.find((r) => r.isValid);
                    if (!result && results.length > 0 && ++unreadableFrames >= UNREADABLE_FRAMES) {
                        hint('unreadable');
                    }

                    if (result) {
                        stopped = true;
                        onDecode({
                            kind: result.symbology === 'DataMatrix' ? 'datamatrix' : 'qr',
                            text: result.text,
                        });
                        return;
                    }
                } catch (error) {
                    console.error("Failed to decode video frame:", error);
                }
            }

            if (performance.now() - startedAt >= SLOW_SCAN_MS) hint('slow');
            scheduleNext();
        };

        const handlePlay = () => {
            if (looping) return;
            looping = true;
            scheduleNext();
        };

        video.addEventListener('play', handlePlay);

        if (!video.paused) {
            handlePlay();
        }

        return () => {
            stopped = true;
            video.removeEventListener('play', handlePlay);
            if (animationFrameRef.current) {
                cancelAnimationFrame(animationFrameRef.current);
                animationFrameRef.current = null;
            }
        };
    }, [active]);
}

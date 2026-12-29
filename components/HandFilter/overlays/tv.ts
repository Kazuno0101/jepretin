// Tema "TV Retro" — tampilan TV/kaset lama di SELURUH canvas: video
// digambar ulang dengan ghost warna (aberasi kromatik lembut), garis
// scanline, dan vignette sudut-tabung. Tiga gaya: VHS / Mono / Warna.
// Tema STATIS: tidak memakai `time` — scanline diam supaya hasil foto
// tetap tajam (scanline bergerak hanya masuk kalau nanti perlu animasi).

import type { OverlayModule, OverlayRenderContext } from '../types';

interface TvPreset {
	id: string;
	label: string;
	/** Filter video dasar. */
	filter: string;
	/** Offset ghost warna (piksel, fraksi lebar canvas). */
	ghost: number;
	/** Opasitas ghost. */
	ghostAlpha: number;
	/** Opasitas scanline. */
	scanAlpha: number;
	/** Kekuatan vignette (0–1). */
	vignette: number;
}

const TV_PRESETS: ReadonlyArray<TvPreset> = [
	{
		id: 'vhs',
		label: 'VHS',
		filter: 'saturate(1.35) contrast(1.08)',
		ghost: 0.006,
		ghostAlpha: 0.35,
		scanAlpha: 0.16,
		vignette: 0.75,
	},
	{
		id: 'mono',
		label: 'Mono',
		filter: 'grayscale(1) contrast(1.2)',
		ghost: 0.004,
		ghostAlpha: 0.25,
		scanAlpha: 0.22,
		vignette: 0.9,
	},
	{
		id: 'warna',
		label: 'Warna',
		filter: 'saturate(1.7) contrast(1.05)',
		ghost: 0.003,
		ghostAlpha: 0.2,
		scanAlpha: 0.1,
		vignette: 0.55,
	},
];

export const DEFAULT_TV_PRESET_ID = TV_PRESETS[0].id;

/** Pattern scanline — dibuat sekali lalu di-cache modul. */
let scanline: CanvasPattern | null | undefined;
function scanlinePattern(ctx: CanvasRenderingContext2D) {
	if (scanline === undefined) {
		const tile = document.createElement('canvas');
		tile.width = 1;
		tile.height = 3;
		const tctx = tile.getContext('2d');
		if (tctx) {
			tctx.fillStyle = 'rgba(0, 0, 0, 1)';
			tctx.fillRect(0, 2, 1, 1);
		}
		scanline = ctx.createPattern(tile, 'repeat');
	}
	return scanline;
}

function render({
	ctx,
	width,
	height,
	video,
	presetId,
}: OverlayRenderContext): void {
	if (!video || !video.videoWidth) return;

	const preset = TV_PRESETS.find((p) => p.id === presetId) ?? TV_PRESETS[0];
	const ghostPx = Math.max(1, Math.round(width * preset.ghost));

	ctx.save();
	// 1) Video dasar dengan filter gaya.
	ctx.filter = preset.filter;
	ctx.drawImage(video, 0, 0, width, height);
	ctx.filter = 'none';

	// 2) Ghost warna: video digambar lagi offset + saturasi tinggi dengan
	//    composite 'screen' → tepi warna "meluber" ala tape VHS.
	ctx.globalCompositeOperation = 'screen';
	ctx.globalAlpha = preset.ghostAlpha;
	ctx.filter = 'saturate(2.6)';
	ctx.drawImage(video, ghostPx, ghostPx / 2, width, height);
	ctx.filter = 'none';
	ctx.globalAlpha = 1;
	ctx.globalCompositeOperation = 'source-over';

	// 3) Scanline: garis gelap horizontal tiap 3px (pattern di-cache).
	const pattern = scanlinePattern(ctx);
	if (pattern) {
		ctx.globalAlpha = preset.scanAlpha;
		ctx.fillStyle = pattern;
		ctx.fillRect(0, 0, width, height);
		ctx.globalAlpha = 1;
	}

	// 4) Vignette sudut tabung: gradasi radial transparan → gelap.
	const r = Math.hypot(width, height) / 2;
	const grad = ctx.createRadialGradient(
		width / 2,
		height / 2,
		r * 0.55,
		width / 2,
		height / 2,
		r,
	);
	grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
	grad.addColorStop(1, `rgba(0, 0, 0, ${preset.vignette})`);
	ctx.fillStyle = grad;
	ctx.fillRect(0, 0, width, height);
	ctx.restore();
}

export default {
	id: 'tv',
	label: 'TV Retro',
	modes: ['photo'],
	presets: TV_PRESETS.map((p) => ({ id: p.id, label: p.label })),
	defaultPresetId: DEFAULT_TV_PRESET_ID,
	render,
} satisfies OverlayModule;

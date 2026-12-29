// Tema "Komik" — filter komik/pop-art SELURUH canvas: video digambar ulang
// dengan kontras/saturasi kuat, lalu pola titik ben-day + tint warna gaya
// cetakan komik. Tiga gaya: Pop / Noir / Duotone.
// Tema STATIS: tidak memakai `time` — bekerja tanpa gesture/wajah (efek
// selalu terlihat di hasil jepretan, konsisten dengan tema "Blur").

import type { OverlayModule, OverlayRenderContext } from '../types';

interface ComicPreset {
	id: string;
	label: string;
	/** Filter diterapkan saat menggambar ulang video. */
	filter: string;
	/** Warna titik ben-day (multiply) + tint latar. */
	dotColor: string;
	tint: string;
	/** Opasitas lapisan titik. */
	dotAlpha: number;
}

const COMIC_PRESETS: ReadonlyArray<ComicPreset> = [
	{
		id: 'pop',
		label: 'Pop',
		filter: 'saturate(1.9) contrast(1.3)',
		dotColor: '#f472b6',
		tint: 'rgba(253, 230, 138, 0.12)',
		dotAlpha: 0.4,
	},
	{
		id: 'noir',
		label: 'Noir',
		filter: 'grayscale(1) contrast(1.55)',
		dotColor: '#1c1917',
		tint: 'rgba(28, 25, 23, 0.08)',
		dotAlpha: 0.3,
	},
	{
		id: 'duotone',
		label: 'Duotone',
		filter: 'grayscale(1) contrast(1.35)',
		dotColor: '#22d3ee',
		tint: 'rgba(34, 211, 238, 0.28)',
		dotAlpha: 0.2,
	},
];

export const DEFAULT_COMIC_PRESET_ID = COMIC_PRESETS[0].id;

/** Pattern titik ben-day per warna — dibuat sekali lalu di-cache modul. */
const dotPatterns = new Map<string, CanvasPattern | null>();
function dotPattern(ctx: CanvasRenderingContext2D, color: string) {
	if (!dotPatterns.has(color)) {
		const tile = document.createElement('canvas');
		tile.width = 12;
		tile.height = 12;
		const tctx = tile.getContext('2d');
		if (tctx) {
			tctx.fillStyle = color;
			tctx.beginPath();
			tctx.arc(3, 3, 2.4, 0, Math.PI * 2);
			tctx.arc(9, 9, 2.4, 0, Math.PI * 2);
			tctx.fill();
		}
		dotPatterns.set(color, ctx.createPattern(tile, 'repeat'));
	}
	return dotPatterns.get(color) ?? null;
}

function render({
	ctx,
	width,
	height,
	video,
	presetId,
}: OverlayRenderContext): void {
	if (!video || !video.videoWidth) return;

	const preset = COMIC_PRESETS.find((p) => p.id === presetId) ?? COMIC_PRESETS[0];

	ctx.save();
	// 1) Video dengan filter gaya cetakan komik (menggantikan lapisan dasar).
	ctx.filter = preset.filter;
	ctx.drawImage(video, 0, 0, width, height);
	ctx.filter = 'none';

	// 2) Titik ben-day (multiply) — tekstur khas halftone komik.
	const pattern = dotPattern(ctx, preset.dotColor);
	if (pattern) {
		ctx.globalCompositeOperation = 'multiply';
		ctx.globalAlpha = preset.dotAlpha;
		ctx.fillStyle = pattern;
		ctx.fillRect(0, 0, width, height);
	}

	// 3) Tint warna gaya (multiply) — menyatukan frame ke satu mood.
	ctx.globalCompositeOperation = 'multiply';
	ctx.globalAlpha = 1;
	ctx.fillStyle = preset.tint;
	ctx.fillRect(0, 0, width, height);
	ctx.restore();
}

export default {
	id: 'comic',
	label: 'Komik',
	modes: ['photo'],
	presets: COMIC_PRESETS.map((p) => ({ id: p.id, label: p.label })),
	defaultPresetId: DEFAULT_COMIC_PRESET_ID,
	render,
} satisfies OverlayModule;

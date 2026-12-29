// Tema "Kacamata" — kacamata di WAJAH berbasis jangkar mata (eyeAnchor):
// lensa di tiap mata, jembatan di antar mata, batang ke arah telinga,
// mengikuti kemiringan kepala. Tiga gaya lensa: Bulat / Hati / Bintang.
// Tema STATIS: tidak memakai `time` (bentuk tetap, enak untuk foto).

import { eyeAnchor } from '../faceGeometry';
import type { OverlayModule, OverlayRenderContext } from '../types';

const INK = '#1c1917';
const GLASS = 'rgba(224, 242, 254, 0.35)';

/** Path satu lensa di ruang LOKAL kacamata (origin = tengah antar mata). */
function traceLens(
	ctx: CanvasRenderingContext2D,
	s: number,
	style: string,
): void {
	ctx.beginPath();
	if (style === 'hati') {
		// Hati kecil menghadap ke bawah (lensa), digeser turun biar mata
		// jatuh di tengah lensa.
		ctx.moveTo(0, s * 0.62);
		ctx.bezierCurveTo(-s * 1.25, -s * 0.1, -s * 0.55, -s * 0.85, 0, -s * 0.3);
		ctx.bezierCurveTo(s * 0.55, -s * 0.85, s * 1.25, -s * 0.1, 0, s * 0.62);
	} else if (style === 'bintang') {
		for (let i = 0; i < 10; i++) {
			const r = i % 2 === 0 ? s * 0.75 : s * 0.42;
			const ang = -Math.PI / 2 + (i * Math.PI) / 5;
			const px = Math.cos(ang) * r;
			const py = Math.sin(ang) * r;
			if (i === 0) ctx.moveTo(px, py);
			else ctx.lineTo(px, py);
		}
	} else {
		// Bulat (default): elips sedikit lebih lebar dari tinggi.
		ctx.ellipse(0, 0, s * 0.8, s * 0.65, 0, 0, Math.PI * 2);
	}
	ctx.closePath();
}

function render({ ctx, width, height, face, presetId }: OverlayRenderContext) {
	if (!face) return;
	const a = eyeAnchor(face.landmarks, width, height);
	if (!a) return;

	// s = setengah jarak antar pusat mata: lensa ditaruh di tiap pusat mata.
	const s = a.width / 2;
	const style = presetId ?? 'bulat';
	const lineW = Math.max(2.5, a.eyeWidth * 0.13);

	ctx.save();
	// Ruang lokal: origin tengah antar mata, sumbu x = garis antar mata
	// (rotate(roll) → kacamata ikut miring bersama kepala).
	ctx.translate((a.left.x + a.right.x) / 2, (a.left.y + a.right.y) / 2);
	ctx.rotate(a.roll);
	ctx.lineWidth = lineW;
	ctx.strokeStyle = INK;
	ctx.fillStyle = GLASS;

	// Sepasang lensa + jembatan + kilau kaca.
	for (const cx of [-s, s]) {
		ctx.save();
		ctx.translate(cx, 0);
		traceLens(ctx, s * 0.85, style);
		ctx.fill();
		ctx.stroke();
		// Kilau miring di kaca (kesan refleksi) — digambar terpotong clip lensa.
		ctx.clip();
		ctx.beginPath();
		ctx.moveTo(-s * 0.35, -s * 0.75);
		ctx.lineTo(-s * 0.1, -s * 0.75);
		ctx.lineTo(-s * 0.45, s * 0.75);
		ctx.lineTo(-s * 0.7, s * 0.75);
		ctx.closePath();
		ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
		ctx.fill();
		ctx.restore();
	}

	// Jembatan di antara lensa.
	ctx.beginPath();
	ctx.moveTo(-s * 0.22, -s * 0.1);
	ctx.quadraticCurveTo(0, -s * 0.42, s * 0.22, -s * 0.1);
	ctx.stroke();

	// Batang ke arah "telinga": keluar dari tepi luar tiap lensa, lurus.
	const temple = s * 0.85;
	ctx.beginPath();
	ctx.moveTo(-s - s * 0.55, -s * 0.08);
	ctx.lineTo(-s - s * 0.55 - temple, -s * 0.18);
	ctx.moveTo(s + s * 0.55, -s * 0.08);
	ctx.lineTo(s + s * 0.55 + temple, -s * 0.18);
	ctx.stroke();
	ctx.restore();
}

export default {
	id: 'glasses',
	label: 'Kacamata',
	modes: ['photo'],
	presets: [
		{ id: 'bulat', label: 'Bulat' },
		{ id: 'hati', label: 'Hati' },
		{ id: 'bintang', label: 'Bintang' },
	],
	defaultPresetId: 'bulat',
	render,
} satisfies OverlayModule;

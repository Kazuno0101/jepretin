import { describe, expect, it } from 'vitest';
import { eyeAnchor, faceAnchor } from './faceGeometry';
import type { Landmark } from './types';

const lm = (x: number, y: number): Landmark => ({ x, y });

/** Wajah dummy 478 landmark; titik penting bisa diatur. */
function faceWith(overrides: Record<number, Landmark>): Landmark[] {
	const marks: Landmark[] = Array.from({ length: 478 }, () => lm(0.5, 0.3));
	marks[10] = lm(0.5, 0.1); // dahi
	marks[152] = lm(0.5, 0.55); // dagu
	marks[234] = lm(0.36, 0.3); // pipi kiri
	marks[454] = lm(0.64, 0.3); // pipi kanan
	marks[1] = lm(0.5, 0.3); // hidung
	marks[61] = lm(0.44, 0.42); // bibir kiri
	marks[291] = lm(0.56, 0.42); // bibir kanan
	for (const [i, m] of Object.entries(overrides)) marks[Number(i)] = m;
	return marks;
}

describe('faceAnchor', () => {
	it('null jika landmark tidak lengkap', () => {
		expect(faceAnchor([lm(0.5, 0.5)], 640, 480)).toBeNull();
	});

	it('menghitung lebar wajah dari tepi pipi (piksel)', () => {
		const a = faceAnchor(faceWith({}), 640, 480);
		expect(a).not.toBeNull();
		// |0.64-0.36| * 640 = 179.2 (y sama → murni horizontal)
		expect(a!.width).toBeCloseTo(179.2, 1);
	});

	it('kepala tegak → roll 0 (rotate(roll) menempatkan -y ke puncak kepala)', () => {
		const a = faceAnchor(faceWith({}), 640, 480);
		expect(a!.roll).toBeCloseTo(0, 5);
	});

	it('kepala miring searah jarum jam → roll positif', () => {
		const a = faceAnchor(
			faceWith({ 234: lm(0.36, 0.26), 454: lm(0.64, 0.34) }),
			640,
			480,
		);
		// vektor kiri→kanan: dx=179.2, dy=38.4 → atan2 positif
		expect(a!.roll).toBeCloseTo(Math.atan2(38.4, 179.2), 5);
		expect(a!.roll).toBeGreaterThan(0);
	});

	it('puncak kepala memakai landmark dahi (10) dalam piksel', () => {
		const a = faceAnchor(faceWith({ 10: lm(0.25, 0.05) }), 640, 480);
		expect(a!.top).toEqual({ x: 160, y: 24 });
	});
});

describe('eyeAnchor', () => {
	/** Wajah dummy dengan 4 sudut mata eksplisit (normalisasi 0–1). */
	function faceWithEyes(
		lOuter: [number, number],
		lInner: [number, number],
		rInner: [number, number],
		rOuter: [number, number],
	): Landmark[] {
		const marks = Array.from({ length: 478 }, () => lm(0.5, 0.3));
		marks[33] = lm(lOuter[0], lOuter[1]);
		marks[133] = lm(lInner[0], lInner[1]);
		marks[362] = lm(rInner[0], rInner[1]);
		marks[263] = lm(rOuter[0], rOuter[1]);
		return marks;
	}

	it('null jika landmark tidak lengkap', () => {
		expect(eyeAnchor([lm(0.5, 0.5)], 640, 480)).toBeNull();
	});

	it('pusat mata = midpoint sudut luar+dalam tiap mata', () => {
		const a = eyeAnchor(
			faceWithEyes([0.4, 0.3], [0.46, 0.3], [0.54, 0.3], [0.6, 0.3]),
			640,
			480,
		);
		expect(a).not.toBeNull();
		expect(a!.left.x).toBeCloseTo(0.43 * 640);
		expect(a!.left.y).toBeCloseTo(0.3 * 480);
		expect(a!.right.x).toBeCloseTo(0.57 * 640);
		expect(a!.right.y).toBeCloseTo(0.3 * 480);
		expect(a!.width).toBeCloseTo(0.14 * 640);
		expect(a!.roll).toBe(0);
	});

	it('eyeWidth = rata-rata panjang kedua mata', () => {
		const a = eyeAnchor(
			faceWithEyes([0.4, 0.3], [0.46, 0.3], [0.54, 0.3], [0.58, 0.3]),
			640,
			480,
		);
		// Kiri 0.06*640 = 38.4; kanan 0.04*640 = 25.6 → rata-rata 32.
		expect(a!.eyeWidth).toBeCloseTo(32);
	});

	it('roll mengikuti kemiringan garis antar pusat mata', () => {
		const a = eyeAnchor(
			faceWithEyes([0.4, 0.28], [0.46, 0.28], [0.54, 0.32], [0.6, 0.32]),
			640,
			480,
		);
		// dx = 0.14*640 = 89.6, dy = 0.04*480 = 19.2.
		expect(a!.roll).toBeCloseTo(Math.atan2(19.2, 89.6));
	});
});

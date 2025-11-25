export type Point = { x: number; y: number };
export type Rect = { x: number; y: number; w: number; h: number };

const DIR_LABELS = ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'] as const;
type DirLabel = typeof DIR_LABELS[number] | '-';

function normalizeAngle(angleRad: number): number {
	while (angleRad < 0) angleRad += Math.PI * 2;
	while (angleRad >= Math.PI * 2) angleRad -= Math.PI * 2;
	return angleRad;
}

export function pointToDirection(
	x: number,
	y: number,
	options: { center: Point; north: Point | null; rotationDeg?: number }
): DirLabel {
	const { center, north, rotationDeg } = options;
	if (!north) return '-';
	const northAngle = Math.atan2(north.y - center.y, north.x - center.x);
	const ang = Math.atan2(y - center.y, x - center.x);
	let rel = ang - northAngle - (rotationDeg || 0) * Math.PI / 180;
	rel = normalizeAngle(rel);
	const step = (Math.PI * 2) / 16;
	// Strict sector binning: where the point lies, no rounding to neighbor
	const base = Math.floor(rel / step) % 16;
	return DIR_LABELS[base];
}

export function dominantDirectionForRect(
	rect: Rect,
	options: {
		center: Point;
		north: Point | null;
		rotationDeg?: number;
		samplesX?: number;
		samplesY?: number;
	}
): DirLabel {
	const { center, north, rotationDeg } = options;
	if (!north) return '-';
	// Center-of-rectangle logic (requested): direction of rectangle center decides
	const cx = rect.x + rect.w / 2;
	const cy = rect.y + rect.h / 2;
	return pointToDirection(cx, cy, { center, north, rotationDeg });
}



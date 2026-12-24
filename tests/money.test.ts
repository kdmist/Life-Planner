import { expect, test } from 'vitest';
import { parseAmount } from '#lib/money.ts';

test('reads amounts the way people type them', () => {
	expect(parseAmount('1250')).toBe(125000);
	expect(parseAmount('1,250')).toBe(125000);
	expect(parseAmount('1,250,000')).toBe(125000000);
	expect(parseAmount('1,250.50')).toBe(125050);
	expect(parseAmount('1250.5')).toBe(125050);
	expect(parseAmount('12,50')).toBe(1250);
	expect(parseAmount(' 1 250 ')).toBe(125000);
	expect(parseAmount('1.15')).toBe(115);
	expect(parseAmount('0')).toBe(0);
});

test('an empty field is empty, anything else that is not an amount is refused', () => {
	expect(parseAmount('')).toBeUndefined();
	expect(parseAmount('  ')).toBeUndefined();
	for (const bad of ['-500', '1e3', 'abc', '12.345', '1,2500', '1.', '.5', '1,25.5', '5 lunch']) {
		expect(parseAmount(bad), bad).toBeNull();
	}
});

import { describe, expect, it } from 'vitest';
import vectors from './vectors/csv-formula-shield.json';
import { runAcceptanceCase } from './scenarios';
import { auditCsv, copyName, parseCsv, previewText, risky, writeCsv, MAX_BYTES } from '../src/csv';

describe('acceptance vectors', () => {
	for (const vector of vectors.cases) it(vector.name, async () => expect(await runAcceptanceCase(vector.args[0])).toEqual(vector.expected));
});

describe('writer invariants', () => {
	it('the escaped output is idempotent with the same policy', () => {
		const a = auditCsv('a,b\n=2,"-1+2"\n\'@x,"a,b"', { retainNegativeNumbers: false });
		const b = auditCsv(a.output, { retainNegativeNumbers: false });
		expect(b.findings).toEqual([]);
		expect(b.output).toBe(a.output);
	});
	it('checks the rows after the 200-entry preview boundary', () => {
		const a = auditCsv('value\n' + Array.from({ length: 250 }, (_, i) => '=1+' + i).join('\n'), { retainNegativeNumbers: false });
		expect(a.findings).toHaveLength(250);
		expect(parseCsv(a.output)[250]).toEqual(["'=1+249"]);
	});
	it('counts UTF-8 bytes rather than UTF-16 characters', () => {
		expect(() => parseCsv('é'.repeat(MAX_BYTES / 2 + 1))).toThrow('over 1 MiB');
		expect(parseCsv('x'.repeat(MAX_BYTES))).toHaveLength(1);
	});
	it('renders control characters and bounds long preview text', () => {
		expect(previewText('\t\n\r')).toBe('"\\t\\n\\r"');
		expect(previewText('x'.repeat(1000))).toHaveLength(178);
		expect(previewText(undefined as never)).toBe('""');
		expect(previewText(Number.NaN as never)).toBe('""');
	});
	it('handles null, empty, BOM+CRLF, and Windows paths defensively', () => {
		expect(risky(null as never, { retainNegativeNumbers: false })).toBe(false);
		expect(risky('', undefined as never)).toBe(false);
		expect(risky('=1', null as never)).toBe(true);
		expect(() => parseCsv(null as never)).toThrow('empty');
		expect(parseCsv('\uFEFFa,b\r\n1,2\r\n')).toEqual([['a', 'b'], ['1', '2']]);
		expect(writeCsv([])).toBe('');
		expect(writeCsv(null as never)).toBe('');
		expect(copyName('folder\\sub\\data.csv', () => false)).toBe('folder/sub/data.escaped.csv');
		expect(() => copyName('', () => false)).toThrow('CSV file');
		expect(() => copyName(null as never, () => false)).toThrow('CSV file');
	});
});

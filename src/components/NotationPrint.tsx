/// <reference types="vite/client" />
import React, { useMemo } from 'react';
import bravuraFontUrl from '@coderline/alphatab/font/Bravura.woff2?url';
import { TabDocument } from '../types/tab';
import { buildAlphaTabScore, NotationStaffMode } from '../utils/alphaTabScore';
import { createNotationSettings, renderNotationSvg } from '../utils/notationRender';

// Width the notation is laid out at, in CSS pixels: 7in, a US Letter page less 3/4in side margins. The print CSS
// sets the notation box to the page width less 3/4in each side, and each part scales to that box, so on narrower
// paper (A4) the notation shrinks slightly and still keeps those margins. Staff scale: alphaTab's default is 1.
export const NOTATION_PRINT_WIDTH = 672;
export const NOTATION_PRINT_SCALE = 0.85;

// alphaTab's root <svg> element (fixed pixel size); it is given a viewBox so it scales with its part
const SVG_ROOT = /<svg\b([^>]*?)\swidth="[^"]*"([^>]*?)\sheight="[^"]*"/;
const scalableSvg = (svg: string, width: number, height: number) =>
  svg.replace(SVG_ROOT, `<svg$1 viewBox="0 0 ${width} ${height}" width="100%" height="100%"$2`);
const percentOfWidth = (px: number) => `${(px / NOTATION_PRINT_WIDTH) * 100}%`;

// The family alphaTab's SVG glyphs use through the "at" class; font-size 34px is alphaTab's music font size
export const NOTATION_FONT_FAMILY = 'alphaTab';
const FONT_CSS = `
@font-face { font-family: '${NOTATION_FONT_FAMILY}'; src: url('${bravuraFontUrl}') format('woff2'); font-display: block; }
.notation-print .at { font-family: '${NOTATION_FONT_FAMILY}'; font-size: 34px; font-style: normal; font-weight: normal; line-height: 1; }
.notation-print .at-surface-svg text { dominant-baseline: alphabetic; white-space: pre; }
`;

/**
 * Standard notation with tablature, drawn by alphaTab, for printing only (hidden on screen). Each laid-out part
 * (chord diagram list, each system) is a block that is not split across pages; alphaTab's credit line is hidden.
 * Parts and the gaps between them are sized relative to the box width (percent margins and aspect ratios), so the
 * whole printout scales to the printable width.
 */
export const NotationPrint: React.FC<{ document: TabDocument; mode: NotationStaffMode }> = ({ document, mode }) => {
  const rendered = useMemo(() => {
    try {
      const settings = createNotationSettings(NOTATION_PRINT_SCALE);
      return renderNotationSvg(buildAlphaTabScore(document, mode, settings), settings, NOTATION_PRINT_WIDTH);
    } catch (err) {
      return { error: err instanceof Error ? err.message : String(err) };
    }
  }, [document, mode]);

  if ('error' in rendered) {
    return <div className="notation-print" role="alert">Standard notation could not be drawn: {rendered.error}</div>;
  }

  let previousBottom = 0;
  return (
    <div className="notation-print" data-mode={mode}>
      <style>{FONT_CSS}</style>
      {rendered.parts.map((part, i) => {
        const gap = Math.max(0, part.y - previousBottom);
        previousBottom = part.y + part.height;
        const height = Math.max(1, part.height);
        return (
          <div
            key={i}
            className={part.isCredit ? 'notation-print-part notation-print-credit' : 'notation-print-part'}
            style={{ position: 'relative', aspectRatio: `${NOTATION_PRINT_WIDTH} / ${height}`, marginTop: percentOfWidth(gap) }}
          >
            <div
              style={{ position: 'absolute', left: percentOfWidth(part.x), top: 0, width: percentOfWidth(part.width), height: '100%' }}
              dangerouslySetInnerHTML={{ __html: scalableSvg(part.svg, part.width, height) }}
            />
          </div>
        );
      })}
    </div>
  );
};

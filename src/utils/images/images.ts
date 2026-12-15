import { IMAGE_COMMON_WIDTHS } from '../globals';

export function getImageWidths(
  imageWidth: number,
  widths: number[] = IMAGE_COMMON_WIDTHS,
): number[] {
  return widths
    .filter((w) => w < imageWidth)
    .concat(imageWidth)
    .sort((a, b) => a - b);
}

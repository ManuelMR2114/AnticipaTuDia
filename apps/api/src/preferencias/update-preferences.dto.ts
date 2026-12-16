import { IsIn, ValidateIf } from 'class-validator';
import {
    FONTS,
    PALETTES,
    TEXT_SIZES,
    type Font,
    type Palette,
    type TextSize,
} from '@agenda/shared';

/** HU-60: parche. Un campo ausente no se toca; null no es válido. */
export class UpdatePreferencesDto {
    @ValidateIf((_objeto, valor) => valor !== undefined)
    @IsIn(TEXT_SIZES)
    textSize?: TextSize;

    @ValidateIf((_objeto, valor) => valor !== undefined)
    @IsIn(FONTS)
    font?: Font;

    @ValidateIf((_objeto, valor) => valor !== undefined)
    @IsIn(PALETTES)
    palette?: Palette;
}

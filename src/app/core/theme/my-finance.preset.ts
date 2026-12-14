import { definePreset } from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';

const palette = (color: string) =>
  Object.fromEntries(
    [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950].map((shade) => [shade, `{${color}.${shade}}`]),
  );

/** Aura com primária índigo sobre surface slate e cantos mais arredondados (ver docs/superpowers/specs/2026-12-14-novo-visual-design.md). */
export const MyFinancePreset = definePreset(Aura, {
  primitive: {
    borderRadius: { none: '0', xs: '4px', sm: '6px', md: '10px', lg: '12px', xl: '16px' },
  },
  semantic: {
    primary: palette('indigo'),
    colorScheme: {
      light: {
        surface: { 0: '#ffffff', ...palette('slate') },
        primary: {
          color: '{indigo.600}',
          contrastColor: '#ffffff',
          hoverColor: '{indigo.700}',
          activeColor: '{indigo.800}',
        },
        highlight: {
          background: '{indigo.50}',
          focusBackground: '{indigo.100}',
          color: '{indigo.700}',
          focusColor: '{indigo.800}',
        },
      },
      dark: {
        surface: { 0: '#ffffff', ...palette('slate') },
        primary: {
          color: '{indigo.400}',
          contrastColor: '{slate.950}',
          hoverColor: '{indigo.300}',
          activeColor: '{indigo.200}',
        },
        highlight: {
          background: 'color-mix(in srgb, {indigo.400}, transparent 84%)',
          focusBackground: 'color-mix(in srgb, {indigo.400}, transparent 76%)',
          color: 'rgba(255, 255, 255, .87)',
          focusColor: 'rgba(255, 255, 255, .87)',
        },
      },
    },
  },
});

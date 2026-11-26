/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Open Sans"', '"Open-Sans"', 'sans-serif'],
      },
      colors: {
        sb: {
          rail: '#07163d',
          primary: '#234292',
          modal: '#234192',
          hover: '#1d3678',
          cobalt: '#1542b7',
          ribbon: '#1761D1',
          headerBtn: '#4d77e4',
          canvas: '#eceef2',
          muted: '#f5f5f5',
          tableHeader: '#E0E0E3',
          tableSubHeader: '#E6E6E6',
          cellBorder: '#dddddd',
          inputBorder: '#cccccc',
          cardBorder: '#e5e5e5',
          divider: '#eeeeee',
          textHeader: '#111111',
          textDark: '#222222',
          textSecondary: '#4A4A4A',
          textMuted: '#8A8A8A',
          running: '#2e972e',
          runningPill: '#76bf2c',
          tripGreen: '#27AE60',
          idle: '#dbb239',
          amber: '#ce9a00',
          stop: '#ff4545',
          inactive: '#3535ff',
          estBlue: '#009AF0',
        },
      },
      boxShadow: {
        'sb-card': '0px 1px 2px #d2d2d2',
        'sb-panel': 'rgba(0, 0, 0, 0.3) 0px 2px 4px',
        'sb-popup': '0 2px 5px 0 rgba(0, 0, 0, 0.16), 0 2px 10px 0 rgba(0, 0, 0, 0.12)',
      },
    },
  },
  plugins: [],
};

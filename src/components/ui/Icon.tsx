import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../../theme/useTheme';

/** 24×24 stroke icons. */
const PATHS = {
  home: 'M3 11l9-7 9 7M5 9.5V20h5v-6h4v6h5V9.5',
  list: 'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01',
  pie: 'M12 3a9 9 0 109 9h-9zM16 3.5A9 9 0 0120.500 8H16z',
  chart: 'M4 20V10M10 20V4M16 20v-7M21 20H3',
  user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c1.500-4 4.500-5.500 8-5.500s6.500 1.500 8 5.500',
  plus: 'M12 5v14M5 12h14',
  back: 'M19 12H5M11 6l-6 6 6 6',
  chevron: 'M9 6l6 6-6 6',
  chevronLeft: 'M15 6l-6 6 6 6',
  chevronDown: 'M6 9l6 6 6-6',
  close: 'M6 6l12 12M18 6L6 18',
  check: 'M5 12.500l4.500 4.500L19 7',
  search: 'M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4',
  filter: 'M4 6h16M7 12h10M10 18h4',
  eye: 'M2 12s3.500-6.500 10-6.500S22 12 22 12s-3.500 6.500-10 6.500S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z',
  eyeOff: 'M3 3l18 18M10.600 5.600c.500-.100.900-.100 1.400-.100 6.500 0 10 6.500 10 6.500a18 18 0 01-3.200 3.900M6.500 7C3.600 8.900 2 12 2 12s3.500 6.500 10 6.500c1.500 0 2.800-.300 4-.800',
  bell: 'M6 16V11a6 6 0 1112 0v5l2 2H4zM10 21h4',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13.500 6.500l4 4',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5',
  settings: 'M4 7h10M18 7h2M4 17h4M12 17h8M16 9a2 2 0 100-4 2 2 0 000 4zM10 19a2 2 0 100-4 2 2 0 000 4z',
  repeat: 'M17 3l3 3-3 3M4 11V9a3 3 0 013-3h13M7 21l-3-3 3-3M20 13v2a3 3 0 01-3 3H4',
  download: 'M12 4v11M7 11l5 5 5-5M4 20h16',
  logout: 'M10 4H5v16h5M15 8l4 4-4 4M19 12H9',
  lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 017 0v3',
  help: 'M12 21a9 9 0 100-18 9 9 0 000 18zM9.500 9.500a2.500 2.500 0 115 .300c-.700 1.200-2.500 1.400-2.500 3M12 16.500h.01',
  info: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 11v6M12 7.500h.01',
  alert: 'M12 4l9 16H3zM12 10v4M12 17h.01',
  up: 'M7 17L17 7M9 7h8v8',
  down: 'M7 7l10 10M17 9v8H9',
  transfer: 'M4 8h14M15 5l3 3-3 3M20 16H6M9 13l-3 3 3 3',
  bank: 'M3 10l9-6 9 6M5 10v8M9.500 10v8M14.500 10v8M19 10v8M3 21h18',
  wallet: 'M4 7h15a1 1 0 011 1v11H5a2 2 0 01-2-2V6a2 2 0 012-2h12v3M16 13.500h.01',
  card: 'M3 6h18v12H3zM3 10h18M7 15h4',
  tag: 'M4 12V4h8l8 8-8 8zM8 8h.01',
  calendar: 'M5 5h14v15H5zM5 10h14M8.500 3v4M15.500 3v4',
  target: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 16a4 4 0 100-8 4 4 0 000 8zM12 12h.01',
  food: 'M7 3v18M4.500 3v5a2.500 2.500 0 005 0V3M17 21V3c-3 2-3.500 6-3.500 10H17',
  basket: 'M3 9h18l-2 11H5zM8 9l3-6M16 9l-3-6',
  bag: 'M5 8h14l-1 13H6zM9 10V7a3 3 0 016 0v3',
  car: 'M4 17v-5l2-6h12l2 6v5zM4 12h16M7 17v2M17 17v2M7.500 14.500h.01M16.500 14.500h.01',
  play: 'M4 5h16v14H4zM10 9l5 3-5 3z',
  bolt: 'M13 3L5 14h6l-1 7 8-11h-6z',
  heart: 'M12 20s-8-4.800-8-10.500A4.300 4.300 0 0112 7a4.300 4.300 0 018 2.500C20 15.200 12 20 12 20z',
  book: 'M5 4h9a3 3 0 013 3v13H8a3 3 0 01-3-3zM5 17a3 3 0 013-3h9M19 6v14',
  plane: 'M3 13l18-9-6 17-3-7zM12 14l9-10',
  trend: 'M3 17l6-6 4 4 8-8M15 7h6v6',
  dots: 'M5 12h.01M12 12h.01M19 12h.01',
  briefcase: 'M3 8h18v12H3zM9 8V5h6v3M3 13h18',
  shield: 'M12 3l8 3v5c0 5-3.400 8.400-8 10-4.600-1.600-8-5-8-10V6z',
  laptop: 'M5 5h14v10H5zM2 19h20',
  phone: 'M7 3h10v18H7zM11 18h2',
};

export type IconName = keyof typeof PATHS;

export function Icon({
  name,
  size = 22,
  color,
}: {
  name: IconName | string;
  size?: number;
  color?: string;
}) {
  const { colors } = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d={PATHS[name as IconName] ?? PATHS.dots}
        stroke={color ?? colors.text}
        strokeWidth={name === 'dots' || name === 'list' ? 2.4 : 1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

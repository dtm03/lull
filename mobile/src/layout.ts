import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Floating tab bar — keep scroll content above it without huge bottom gutters. */
export const TAB_BAR_CLEARANCE = 50;

/** First line of text: only the notch / status-bar inset — no extra banner offset. */
export function contentTopInset(safeTop: number): number {
  return safeTop;
}

export function usePageInsets() {
  const insets = useSafeAreaInsets();
  return {
    paddingTop: contentTopInset(insets.top),
    paddingBottom: insets.bottom + TAB_BAR_CLEARANCE,
  };
}
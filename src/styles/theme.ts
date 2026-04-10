export const Colors = {
    primary: '#003594',
    secondary: '#D32F2F',
    accent: '#F39C12',
    background: '#F8F9FB',
    white: '#FFFFFF',
    text: '#0D1B3E',
    textLight: '#556588',
    border: '#E0E4EC',
    success: '#27AE60',
    hold: '#BDC3C7',
    inputBg: '#FFFFFF',
    shadow: '#000000',
    card: '#FFFFFF',
    danger: '#D32F2F'
};

export const Spacing = {
    xs: 4,
    s: 8,
    m: 16,
    l: 24,
    xl: 32
};

export const Typography = {
    h1: { fontSize: 28, fontWeight: '700' as const, color: Colors.text },
    h2: { fontSize: 24, fontWeight: '700' as const, color: Colors.text },
    h3: { fontSize: 18, fontWeight: '600' as const, color: Colors.text },
    body: { fontSize: 14, fontWeight: '400' as const, color: Colors.text },
    caption: { fontSize: 12, fontWeight: '400' as const, color: Colors.textLight },
    label: { fontSize: 14, fontWeight: '600' as const, color: Colors.textLight, marginBottom: 8 }
};

export const Shadows = {
    default: {
        shadowColor: Colors.shadow,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
        elevation: 5
    }
};

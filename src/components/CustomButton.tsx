import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ViewStyle, TextStyle, ActivityIndicator } from 'react-native';
import { Colors, Spacing, Typography, Shadows } from '../styles/theme';

interface CustomButtonProps {
    title: string;
    onPress: () => void;
    style?: ViewStyle;
    textStyle?: TextStyle;
    loading?: boolean;
    disabled?: boolean;
    variant?: 'primary' | 'secondary' | 'outline';
}

const CustomButton: React.FC<CustomButtonProps> = ({ 
    title, onPress, style, textStyle, loading, disabled, variant = 'primary' 
}) => {
    const getButtonStyle = () => {
        switch (variant) {
            case 'secondary': return styles.secondary;
            case 'outline': return styles.outline;
            default: return styles.primary;
        }
    };

    const getTextStyle = () => {
        switch (variant) {
            case 'outline': return { color: Colors.primary };
            default: return { color: Colors.white };
        }
    };

    return (
        <TouchableOpacity 
            onPress={onPress} 
            disabled={loading || disabled}
            activeOpacity={0.8}
            style={[styles.button, getButtonStyle(), style, disabled && styles.disabled]}
        >
            {loading ? (
                <ActivityIndicator color={variant === 'outline' ? Colors.primary : Colors.white} />
            ) : (
                <Text style={[styles.text, getTextStyle(), textStyle]}>{title}</Text>
            )}
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    button: {
        paddingVertical: 18,
        paddingHorizontal: Spacing.xl,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
        marginVertical: Spacing.s,
        ...Shadows.default,
    },
    primary: {
        backgroundColor: Colors.primary,
    },
    secondary: {
        backgroundColor: Colors.secondary,
    },
    outline: {
        backgroundColor: 'transparent',
        borderWidth: 2,
        borderColor: Colors.primary,
        elevation: 0,
        shadowOpacity: 0
    },
    disabled: {
        backgroundColor: Colors.border,
        elevation: 0,
        shadowOpacity: 0
    },
    text: {
        fontSize: 16,
        fontWeight: '800',
        letterSpacing: 1.2,
        textTransform: 'uppercase'
    }
});

export default CustomButton;

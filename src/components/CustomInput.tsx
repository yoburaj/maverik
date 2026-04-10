import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, ViewStyle, TextStyle, TouchableOpacity, Animated } from 'react-native';
import { Colors, Spacing, Typography } from '../styles/theme';

interface CustomInputProps {
    label?: string;
    placeholder: string;
    value: string;
    onChangeText: (text: string) => void;
    secureTextEntry?: boolean;
    multiline?: boolean;
    containerStyle?: ViewStyle;
    inputStyle?: TextStyle;
    leftIcon?: React.ReactNode;
    rightIcon?: React.ReactNode;
    onRightIconPress?: () => void;
    keyboardType?: 'default' | 'numeric' | 'email-address';
    maxLength?: number;
}

const CustomInput: React.FC<CustomInputProps> = ({ 
    label, placeholder, value, onChangeText, secureTextEntry, multiline, containerStyle, inputStyle,
    leftIcon, rightIcon, onRightIconPress, keyboardType, maxLength
}) => {
    const [isFocused, setIsFocused] = useState(false);
    const borderColor = new Animated.Value(0);

    const handleFocus = () => {
        setIsFocused(true);
        Animated.timing(borderColor, {
            toValue: 1,
            duration: 200,
            useNativeDriver: false,
        }).start();
    };

    const handleBlur = () => {
        setIsFocused(false);
        Animated.timing(borderColor, {
            toValue: 0,
            duration: 200,
            useNativeDriver: false,
        }).start();
    };

    const animatedBorderColor = borderColor.interpolate({
        inputRange: [0, 1],
        outputRange: [Colors.border, Colors.primary]
    });

    return (
        <View style={[styles.container, containerStyle]}>
            {label && (
                <Text style={[
                    styles.label, 
                    isFocused && { color: Colors.primary }
                ]}>
                    {label}
                </Text>
            )}
            <Animated.View style={[
                styles.inputWrapper, 
                { borderColor: animatedBorderColor },
                isFocused && styles.inputWrapperFocused,
                multiline && styles.inputWrapperMultiline
            ]}>
                {leftIcon && (
                    <View style={[
                        styles.leftIconContainer,
                        multiline && styles.iconContainerMultiline
                    ]}>
                        {React.isValidElement(leftIcon) 
                            ? React.cloneElement(leftIcon as React.ReactElement<any>, {
                                color: isFocused ? Colors.primary : Colors.textLight
                              }) 
                            : leftIcon
                        }
                    </View>
                )}
                <TextInput
                    style={[
                        styles.input, 
                        multiline && styles.multiline, 
                        inputStyle, 
                        !!leftIcon && styles.inputWithLeftIcon,
                        !!rightIcon && styles.inputWithRightIcon
                    ]}
                    placeholder={placeholder}
                    placeholderTextColor="rgba(85, 101, 136, 0.4)"
                    value={value}
                    onChangeText={onChangeText}
                    secureTextEntry={secureTextEntry}
                    multiline={multiline}
                    keyboardType={keyboardType}
                    maxLength={maxLength}
                    onFocus={handleFocus}
                    onBlur={handleBlur}
                    textAlignVertical={multiline ? 'top' : 'center'}
                />
                {rightIcon && (
                    <TouchableOpacity 
                        style={[
                            styles.rightIconContainer,
                            multiline && styles.iconContainerMultiline
                        ]} 
                        onPress={onRightIconPress}
                        disabled={!onRightIconPress}
                    >
                        {rightIcon}
                    </TouchableOpacity>
                )}
            </Animated.View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginBottom: 20,
    },
    label: {
        fontSize: 11,
        fontWeight: '900',
        color: Colors.textLight,
        marginBottom: 7,
        marginLeft: 4,
        textTransform: 'uppercase',
        letterSpacing: 1.5
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        position: 'relative',
        backgroundColor: Colors.white,
        borderWidth: 1,
        borderRadius: 15,
        height: 58,
        // Default shadow
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.03,
        shadowRadius: 10,
        elevation: 1,
    },
    inputWrapperFocused: {
        backgroundColor: Colors.white,
        shadowColor: Colors.primary,
        shadowOpacity: 0.08,
        shadowRadius: 15,
        elevation: 3,
    },
    inputWrapperMultiline: {
        height: 'auto',
        minHeight: 120,
        alignItems: 'flex-start',
    },
    input: {
        flex: 1,
        paddingHorizontal: 16,
        paddingVertical: 12,
        fontSize: 15,
        fontWeight: '400',
        color: Colors.text,
        height: '100%',
    },
    inputWithLeftIcon: {
        paddingLeft: 42,
    },
    inputWithRightIcon: {
        paddingRight: 45,
    },
    multiline: {
        height: 120,
        paddingTop: 15,
    },
    leftIconContainer: {
        position: 'absolute',
        left: 14,
        zIndex: 1,
        height: '100%',
        justifyContent: 'center',
        alignItems: 'center',
        width: 24,
    },
    rightIconContainer: {
        position: 'absolute',
        right: 14,
        height: '100%',
        justifyContent: 'center',
        alignItems: 'center',
        width: 32,
    },
    iconContainerMultiline: {
        height: 58,
        justifyContent: 'center',
    }
});

export default CustomInput;

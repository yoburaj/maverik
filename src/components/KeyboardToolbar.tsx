import React, { useEffect, useState } from 'react';
import {
    Animated,
    Keyboard,
    KeyboardEvent,
    Platform,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
    ScrollView,
    Dimensions
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { Colors } from '../styles/theme';

const { width } = Dimensions.get('window');

const KeyboardToolbar = () => {
    const [keyboardHeight, setKeyboardHeight] = useState(0);
    const [isVisible, setIsVisible] = useState(false);
    const insets = useSafeAreaInsets();
    const translateY = useState(new Animated.Value(60))[0];
    const opacity = useState(new Animated.Value(0))[0];

    useEffect(() => {
        const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
        const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

        const showSubscription = Keyboard.addListener(showEvent, (e: KeyboardEvent) => {
            setKeyboardHeight(e.endCoordinates.height);
            setIsVisible(true);
            
            Animated.parallel([
                Animated.spring(translateY, {
                    toValue: 0,
                    useNativeDriver: true,
                    friction: 8,
                    tension: 40
                }),
                Animated.timing(opacity, {
                    toValue: 1,
                    duration: 200,
                    useNativeDriver: true
                })
            ]).start();
        });

        const hideSubscription = Keyboard.addListener(hideEvent, () => {
            Animated.parallel([
                Animated.timing(translateY, {
                    toValue: 60,
                    duration: 200,
                    useNativeDriver: true
                }),
                Animated.timing(opacity, {
                    toValue: 0,
                    duration: 200,
                    useNativeDriver: true
                })
            ]).start(() => {
                setIsVisible(false);
                setKeyboardHeight(0);
            });
        });

        return () => {
            showSubscription.remove();
            hideSubscription.remove();
        };
    }, []);

    if (!isVisible && keyboardHeight === 0) return null;

    const handleDone = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        Keyboard.dismiss();
    };

    const handleAction = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    };

    const suggestions = ['COMPLETED', 'ON HOLD', 'URGENT', 'SITE VISIT'];
    const formatting = [
        { icon: 'format-bold', label: '**' },
        { icon: 'format-list-bulleted', label: '• ' },
        { icon: 'format-italic', label: '_' },
        { icon: 'link-variant', label: 'http://' }
    ];

    return (
        <Animated.View 
            style={[
                styles.container, 
                { 
                    bottom: Platform.OS === 'ios' ? keyboardHeight : (keyboardHeight > 0 ? keyboardHeight : 0),
                    transform: [{ translateY }],
                    opacity
                }
            ]}
        >
            <View style={styles.toolbar}>
                <ScrollView 
                    horizontal 
                    showsHorizontalScrollIndicator={false} 
                    contentContainerStyle={styles.actionsContainer}
                    keyboardShouldPersistTaps="handled"
                >
                    <View style={styles.section}>
                        <Icon name="text-box-search-outline" size={16} color={Colors.textLight} style={{ marginRight: 8 }} />
                        {suggestions.map((text, i) => (
                            <TouchableOpacity key={i} style={styles.suggestionBtn} onPress={handleAction}>
                                <Text style={styles.suggestionText}>{text}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                    
                    <View style={styles.verticalDivider} />

                    <View style={styles.section}>
                        {formatting.map((item, i) => (
                            <TouchableOpacity key={i} style={styles.formatBtn} onPress={handleAction}>
                                <Icon name={item.icon} size={20} color={Colors.primary} />
                            </TouchableOpacity>
                        ))}
                    </View>
                </ScrollView>

                <TouchableOpacity style={styles.doneButton} onPress={handleDone}>
                    <Text style={styles.doneText}>DONE</Text>
                    <Icon name="chevron-down" size={20} color={Colors.white} />
                </TouchableOpacity>
            </View>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        left: 0,
        right: 0,
        backgroundColor: '#FFFFFF',
        borderTopWidth: 1,
        borderTopColor: '#EEF2F6',
        zIndex: 9999,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
        elevation: 25,
    },
    toolbar: {
        height: 54,
        flexDirection: 'row',
        alignItems: 'center',
        paddingLeft: 12,
        paddingRight: 8,
    },
    actionsContainer: {
        alignItems: 'center',
        paddingRight: 10,
    },
    section: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    suggestionBtn: {
        backgroundColor: '#F1F5F9',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 8,
        marginRight: 8,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    suggestionText: {
        fontSize: 10,
        fontWeight: '800',
        color: '#475569',
        letterSpacing: 0.5,
    },
    formatBtn: {
        width: 36,
        height: 36,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 4,
        backgroundColor: '#F8FAFC',
    },
    verticalDivider: {
        width: 1,
        height: 24,
        backgroundColor: '#E2E8F0',
        marginHorizontal: 12,
    },
    doneButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.primary || '#002D72',
        paddingHorizontal: 14,
        height: 38,
        borderRadius: 12,
        marginLeft: 'auto',
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 4,
    },
    doneText: {
        color: '#FFFFFF',
        fontWeight: '900',
        fontSize: 11,
        letterSpacing: 1.2,
        marginRight: 4,
    }
});

export default KeyboardToolbar;

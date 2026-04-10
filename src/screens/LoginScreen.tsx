import { useNavigation } from '@react-navigation/native';
import React, { useState } from 'react';
import { 
    Alert, 
    Dimensions, 
    Image, 
    KeyboardAvoidingView, 
    Platform, 
    ScrollView,
    StatusBar, 
    StyleSheet, 
    Text, 
    TouchableOpacity, 
    View 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import CustomButton from '../components/CustomButton';
import CustomInput from '../components/CustomInput';
import { Colors, Shadows } from '../styles/theme';

const { width } = Dimensions.get('window');

const LoginScreen = () => {
    const navigation = useNavigation<any>();
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [isPasswordVisible, setIsPasswordVisible] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleLogin = () => {
        if (!username || !password) {
            Alert.alert('System Alert', 'Valid credentials are required to initialize this terminal.');
            return;
        }

        setLoading(true);
        setTimeout(() => {
            if (username.toLowerCase() === 'admin' && password === 'admin123') {
                navigation.replace('DashboardSelection', { username });
            } else {
                Alert.alert('Access Denied', 'The credentials provided do not match our secure records.');
            }
            setLoading(false);
        }, 1500);
    };

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" translucent={false} />

            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
            >
                <ScrollView 
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >
                    <View style={styles.content}>
                        <View style={styles.headerSection}>
                            <View style={styles.brandingBox}>
                                <Image
                                    source={require('../assets/logo.png')}
                                    style={styles.logoImage}
                                    resizeMode="contain"
                                />
                            </View>
                            <Text style={styles.brandTitle}>MAVERIK</Text>
                            <View style={styles.divider} />
                            <Text style={styles.brandSubtitle}>FACILITY MANAGEMENT PVT LTD</Text>
                        </View>

                        <View style={styles.mainCard}>
                            <View style={styles.loginHeader}>
                                <Icon name="shield-lock" size={24} color={Colors.primary} />
                                <Text style={styles.loginTitle}>Secure Terminal Access</Text>
                            </View>

                            <View style={styles.inputGroup}>
                                <CustomInput
                                    label="Username"
                                    placeholder="Enter username"
                                    value={username}
                                    onChangeText={setUsername}
                                    leftIcon={<Icon name="account-circle-outline" size={20} color={Colors.textLight} />}
                                />

                                <View style={{ height: 10 }} />

                                <CustomInput
                                    label="Password"
                                    placeholder="••••••••"
                                    value={password}
                                    onChangeText={setPassword}
                                    secureTextEntry={!isPasswordVisible}
                                    leftIcon={<Icon name="lock-outline" size={20} color={Colors.textLight} />}
                                    rightIcon={
                                        <Icon
                                            name={isPasswordVisible ? "eye-off" : "eye"}
                                            size={22}
                                            color={Colors.primary}
                                        />
                                    }
                                    onRightIconPress={() => setIsPasswordVisible(!isPasswordVisible)}
                                />
                            </View>

                            <CustomButton
                                title="LOGIN"
                                onPress={handleLogin}
                                loading={loading}
                                style={styles.loginBtn}
                                textStyle={styles.loginBtnText}
                            />

                        <TouchableOpacity style={styles.supportLink}>
                                <Text style={styles.supportText}>FORGOT CREDENTIALS? CONTACT IT SUPPORT</Text>
                            </TouchableOpacity>
                        </View>
                        
                        <View style={styles.footerInner}>
                            <View style={styles.statusDot} />
                            <Text style={styles.footerText}>SECURE FIELD TERMINAL • v4.12.0 REV 2</Text>
                        </View>
                        <View style={{ height: 20 }} />
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    scrollContent: {
        flexGrow: 1,
    },
    content: {
        flex: 1,
        paddingHorizontal: 30,
        justifyContent: 'center',
        paddingBottom: 50,
    },
    headerSection: {
        alignItems: 'center',
        marginBottom: 40,
    },
    brandingBox: {
        width: 120,
        height: 120,
        backgroundColor: '#F8F9FB',
        borderRadius: 30,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 20,
        borderWidth: 1,
        borderColor: '#ECF0F1',
    },
    logoImage: {
        width: 80,
        height: 80,
    },
    brandTitle: {
        fontSize: 32,
        fontWeight: '900',
        color: Colors.primary,
        letterSpacing: 4,
    },
    divider: {
        width: 40,
        height: 3,
        backgroundColor: Colors.accent,
        marginVertical: 10,
        borderRadius: 2,
    },
    brandSubtitle: {
        fontSize: 10,
        fontWeight: '900',
        color: Colors.textLight,
        letterSpacing: 2,
    },
    mainCard: {
        backgroundColor: Colors.white,
        borderRadius: 30,
        padding: 30,
        width: '100%',
        ...Shadows.default,
        borderWidth: 1,
        borderColor: '#F0F3F4',
    },
    loginHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 25,
        gap: 10,
    },
    loginTitle: {
        fontSize: 16,
        fontWeight: '900',
        color: Colors.primary,
        letterSpacing: 1,
    },
    inputGroup: {
        marginBottom: 20,
    },
    loginBtn: {
        height: 60,
        borderRadius: 18,
        backgroundColor: Colors.primary,
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.2,
        shadowRadius: 15,
        elevation: 10,
    },
    loginBtnText: {
        fontSize: 14,
        fontWeight: '900',
        letterSpacing: 1.5,
    },
    supportLink: {
        marginTop: 20,
        alignItems: 'center',
    },
    supportText: {
        color: Colors.textLight,
        fontSize: 9,
        fontWeight: '900',
        letterSpacing: 1,
    },
    footerInner: {
        marginTop: 40,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    statusDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: '#4CAF50',
    },
    footerText: {
        fontSize: 9,
        color: Colors.textLight,
        fontWeight: '900',
        letterSpacing: 1,
        opacity: 0.5,
    }
});

export default LoginScreen;

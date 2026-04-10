import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { Colors, Spacing, Typography } from '../styles/theme';

interface SectionHeaderProps {
    title: string;
    icon: string;
}

const SectionHeader: React.FC<SectionHeaderProps> = ({ title, icon }) => {
    return (
        <View style={styles.container}>
            <View style={styles.iconContainer}>
                <Icon name={icon} size={22} color={Colors.primary} />
            </View>
            <Text style={[Typography.h3, styles.title]}>{title}</Text>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: Spacing.m,
        marginBottom: Spacing.s,
    },
    iconContainer: {
        width: 36,
        height: 36,
        borderRadius: 10,
        backgroundColor: 'rgba(0, 53, 148, 0.08)',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12
    },
    title: {
        fontSize: 18,
        fontWeight: '800',
        color: Colors.text,
        letterSpacing: 0.2
    }
});

export default SectionHeader;

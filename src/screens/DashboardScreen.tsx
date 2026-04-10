import { useNavigation, useRoute } from '@react-navigation/native';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    KeyboardAvoidingView,
    Modal,
    Platform,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { getDBConnection, saveProject } from '../api/database';
import CustomButton from '../components/CustomButton';
import CustomInput from '../components/CustomInput';
import { Colors, Shadows } from '../styles/theme';

const DashboardScreen = () => {
    const navigation = useNavigation<any>();
    const route = useRoute<any>();
    const insets = useSafeAreaInsets();
    const { type } = route.params;

    // Form State
    const [projectName, setProjectName] = useState('');
    const [inchargeName, setInchargeName] = useState('');
    const [companyName, setCompanyName] = useState('');
    const [location, setLocation] = useState('');
    const [employees, setEmployees] = useState<string[]>([]);
    const [newEmployee, setNewEmployee] = useState('');
    const [status, setStatus] = useState('In Progress');
    const [remarks, setRemarks] = useState('');
    const [files, setFiles] = useState<any[]>([]);
    const [selectedCategory, setSelectedCategory] = useState('MOM');

    const [isEmpModalVisible, setIsEmpModalVisible] = useState(false);
    const [saving, setSaving] = useState(false);

    const categories = ['MOM', 'Site Report', 'Expenses', 'Photos'];

    useEffect(() => {
        const initDB = async () => {
            await getDBConnection();
        };
        initDB();
    }, []);

    const addEmployee = () => {
        if (newEmployee.trim()) {
            setEmployees([...employees, newEmployee.trim()]);
            setNewEmployee('');
            setIsEmpModalVisible(false);
        }
    };

    const removeEmployee = (index: number) => {
        const newEmps = [...employees];
        newEmps.splice(index, 1);
        setEmployees(newEmps);
    };

    const pickDocument = async () => {
        try {
            const result = await DocumentPicker.getDocumentAsync({
                type: [
                    'image/*',
                    'application/pdf',
                    'application/msword',
                    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                    'application/vnd.ms-excel',
                    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
                ],
                copyToCacheDirectory: true,
                multiple: true,
            });

            if (!result.canceled) {
                const newFiles = await Promise.all(result.assets.map(async (fileAsset) => {
                    const uniqueName = `${Date.now()}_${fileAsset.name}`;
                    const source = new FileSystem.File(fileAsset.uri);
                    const destination = new FileSystem.File(FileSystem.Paths.document, uniqueName);

                    source.copy(destination);

                    return {
                        name: fileAsset.name,
                        path: destination.uri,
                        category: selectedCategory,
                        size: fileAsset.size
                    };
                }));

                setFiles([...files, ...newFiles]);
                Alert.alert("Batch Archive", `${newFiles.length} file(s) recorded under ${selectedCategory}`);
            }
        } catch (err) {
            console.error(err);
            Alert.alert("Process Error", "Failed to archive document log.");
        }
    };

    const handleSubmit = async () => {
        if (!projectName || !inchargeName) {
            Alert.alert("Required Fields", "Please provide Project Name and Incharge identity.");
            return;
        }

        setSaving(true);
        try {
            const db = await getDBConnection();
            const projectData = {
                name: projectName,
                type: type,
                incharge: inchargeName,
                company: companyName,
                location: location,
                status: status,
                remarks: remarks
            };

            await saveProject(db, projectData, employees, files);

            Alert.alert("System Sync", "Project log recorded successfully.", [
                { text: "CLOSE", onPress: () => navigation.goBack() }
            ]);
        } catch (error: any) {
            console.error(error);
            Alert.alert("Process Error", `Failed to sync project data locally. ${error.message || ""}`);
        } finally {
            setSaving(false);
        }
    };

    const StatusOption = ({ label, value, icon }: { label: string, value: string, icon: string }) => {
        const isActive = status === value;
        const getStatusColor = () => {
            if (value === 'Completed') return '#4CAF50';
            if (value === 'In Progress') return '#FF9800';
            if (value === 'Hold') return '#F44336';
            return Colors.primary;
        };

        const activeColor = getStatusColor();

        return (
            <TouchableOpacity
                style={[
                    styles.statusItem,
                    isActive && { backgroundColor: activeColor, borderColor: activeColor }
                ]}
                onPress={() => setStatus(value)}
            >
                <Icon name={icon} size={20} color={isActive ? Colors.white : Colors.textLight} />
                <Text style={[styles.statusLabel, isActive && styles.statusLabelActive]}>{label}</Text>
            </TouchableOpacity>
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor="#0F172A" translucent={false} />

            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.actionBtn}>
                    <Icon name="chevron-left" size={28} color={Colors.white} />
                </TouchableOpacity>
                <View style={styles.headerTitleContainer}>
                    <Text style={styles.headerTitle}>{type.toUpperCase()} DEPLOYMENT</Text>
                    <Text style={styles.headerSubtitle}>SITE LOG ENTRY SHEET</Text>
                </View>
                <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={() => {
                        Alert.alert("Logout", "End session?", [
                            { text: "Cancel", style: "cancel" },
                            { text: "Logout", onPress: () => navigation.reset({ index: 0, routes: [{ name: 'Login' }] }), style: 'destructive' }
                        ]);
                    }}
                >
                    <Icon name="logout-variant" size={24} color="#D32F2F" />
                </TouchableOpacity>
            </View>

            <KeyboardAvoidingView 
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 125 : 20}
            >
                <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
                    {/* Identity Section */}
                    {/* ... rest of the ScrollView content ... */}
                {/* Identity Section */}
                <View style={styles.sectionCard}>
                    <View style={styles.sectionTitleRow}>
                        <View style={styles.sectionIconBox}>
                            <Icon name="clipboard-text-outline" size={20} color={Colors.primary} />
                        </View>
                        <Text style={styles.sectionTitle}>PROJECT DETAILS</Text>
                    </View>

                    <CustomInput
                        label="Project Name"
                        placeholder="Current site mission..."
                        value={projectName}
                        onChangeText={setProjectName}
                        leftIcon={<Icon name="layers-outline" size={20} />}
                    />

                    <View style={styles.row}>
                        <View style={{ flex: 1, marginRight: 10 }}>
                            <CustomInput
                                label="Incharge Name"
                                placeholder="Name"
                                value={inchargeName}
                                onChangeText={setInchargeName}
                                leftIcon={<Icon name="account-tie-outline" size={20} />}
                            />
                        </View>
                        <View style={{ flex: 1 }}>
                            <CustomInput
                                label="Site Name"
                                placeholder="Company"
                                value={companyName}
                                onChangeText={setCompanyName}
                                leftIcon={<Icon name="domain" size={20} />}
                            />
                        </View>
                    </View>

                        <CustomInput
                            label="Location"
                            placeholder="Site Address / Zone"
                            value={location}
                            onChangeText={setLocation}
                            containerStyle={{ flex: 1 }}
                            leftIcon={<Icon name="map-marker-outline" size={20} />}
                        />
                </View>

                {/* Team Section */}
                <View style={styles.sectionCard}>
                    <View style={styles.sectionTitleRow}>
                        <View style={[styles.sectionIconBox, { backgroundColor: '#E3F2FD' }]}>
                            <Icon name="account-group" size={20} color={Colors.primary} />
                        </View>
                        <Text style={styles.sectionTitle}>WORKERS NAME</Text>
                        <TouchableOpacity style={styles.addBtnSmall} onPress={() => setIsEmpModalVisible(true)}>
                            <Icon name="plus" size={16} color={Colors.white} />
                            <Text style={styles.addBtnText}>ADD</Text>
                        </TouchableOpacity>
                    </View>

                    {employees.length === 0 ? (
                        <View style={styles.emptyContainer}>
                            <Text style={styles.emptyText}>No personnel assigned to this log.</Text>
                        </View>
                    ) : (
                        <View style={styles.chipGrid}>
                            {employees.map((emp, index) => (
                                <View key={index} style={styles.badge}>
                                    <Text style={styles.badgeText}>{emp}</Text>
                                    <TouchableOpacity onPress={() => removeEmployee(index)} style={styles.badgeRemove}>
                                        <Icon name="close-circle" size={16} color={Colors.textLight} />
                                    </TouchableOpacity>
                                </View>
                            ))}
                        </View>
                    )}
                </View>

                {/* Documentation Section */}
                <View style={styles.sectionCard}>
                    <View style={styles.sectionTitleRow}>
                        <View style={[styles.sectionIconBox, { backgroundColor: '#F3E5F5' }]}>
                            <Icon name="folder-zip-outline" size={20} color="#7B1FA2" />
                        </View>
                        <Text style={styles.sectionTitle}>ATTACHMENTS</Text>
                    </View>

                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
                        {categories.map((cat) => (
                            <TouchableOpacity
                                key={cat}
                                style={[styles.categoryTab, selectedCategory === cat && styles.categoryTabActive]}
                                onPress={() => setSelectedCategory(cat)}
                            >
                                <Text style={[styles.categoryTabText, selectedCategory === cat && styles.categoryTabTextActive]}>{cat}</Text>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>

                    <TouchableOpacity style={styles.dropZone} onPress={pickDocument}>
                        <Icon name="cloud-upload-outline" size={32} color={Colors.textLight} />
                        <Text style={styles.dropTitle}>Tap to archive logs</Text>
                        <Text style={styles.dropSubtitle}>MAX: 10MB • PDF, JPG, PNG</Text>
                    </TouchableOpacity>
                </View>

                {/* Status Section */}
                <View style={styles.sectionCard}>
                    <View style={styles.sectionTitleRow}>
                        <View style={[styles.sectionIconBox, { backgroundColor: '#FFF3E0' }]}>
                            <Icon name="progress-check" size={20} color="#E65100" />
                        </View>
                        <Text style={styles.sectionTitle}>WORK PROGRESS</Text>
                    </View>

                    <View style={styles.statusGrid}>
                        <StatusOption label="Ongoing" value="In Progress" icon="clock-outline" />
                        <StatusOption label="Finished" value="Completed" icon="check-decagram-outline" />
                        <StatusOption label="Hold" value="Hold" icon="alert-circle-outline" />
                    </View>
                </View>

                {/* Remarks Section */}
                <View style={styles.sectionCard}>
                    <View style={styles.sectionTitleRow}>
                        <View style={[styles.sectionIconBox, { backgroundColor: '#E8F5E9' }]}>
                            <Icon name="comment-text-outline" size={20} color="#2E7D32" />
                        </View>
                        <Text style={styles.sectionTitle}>FIELD REMARKS</Text>
                    </View>
                    <CustomInput
                        placeholder="Detail site observations, safety requirements or critical blockers..."
                        value={remarks}
                        onChangeText={setRemarks}
                        multiline
                        containerStyle={{ minHeight: 100 }}
                        leftIcon={<Icon name="comment-processing-outline" size={20} />}
                    />
                </View>

                <CustomButton
                    title="SAVE & SYNC SITE LOG"
                    onPress={handleSubmit}
                    loading={saving}
                    style={styles.submitBtn}
                />

                <View style={{ height: 30 }} />
            </ScrollView>
        </KeyboardAvoidingView>

            {/* Modern Employee Modal */}
            <Modal visible={isEmpModalVisible} transparent animationType="slide">
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalHeaderTitle}>Add Team Member</Text>
                            <TouchableOpacity onPress={() => setIsEmpModalVisible(false)}>
                                <Icon name="close" size={24} color={Colors.text} />
                            </TouchableOpacity>
                        </View>
                        <TextInput
                            style={styles.modalInput}
                            placeholder="Enter full name"
                            value={newEmployee}
                            onChangeText={setNewEmployee}
                            autoFocus
                        />
                        <TouchableOpacity style={styles.modalActionBtn} onPress={addEmployee}>
                            <Text style={styles.modalActionText}>ADD TO WORKERS NAME</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F4F7FA',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        height: 70,
        backgroundColor: '#0F172A',
        borderBottomLeftRadius: 25,
        borderBottomRightRadius: 25,
        ...Shadows.default,
        shadowOpacity: 0.3,
        elevation: 15,
        zIndex: 10,
    },
    actionBtn: {
        width: 44,
        height: 44,
        borderRadius: 12,
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerTitleContainer: {
        alignItems: 'center',
    },
    headerTitle: {
        fontSize: 14,
        fontWeight: '900',
        color: '#FFFFFF',
        letterSpacing: 1.5,
    },
    headerSubtitle: {
        fontSize: 9,
        color: 'rgba(255, 255, 255, 0.6)',
        fontWeight: '700',
        marginTop: 2,
        letterSpacing: 1,
    },
    scrollContainer: {
        padding: 20,
    },
    sectionCard: {
        backgroundColor: Colors.white,
        borderRadius: 24,
        padding: 20,
        marginBottom: 20,
        ...Shadows.default,
        shadowOpacity: 0.05,
    },
    sectionTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 20,
    },
    sectionIconBox: {
        width: 36,
        height: 36,
        borderRadius: 10,
        backgroundColor: 'rgba(0, 53, 148, 0.08)',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    sectionTitle: {
        fontSize: 14,
        fontWeight: '900',
        color: Colors.primary,
        letterSpacing: 1,
        flex: 1,
    },
    row: {
        flexDirection: 'row',
    },
    inputWithIcon: {
        flexDirection: 'row',
        alignItems: 'center',
        position: 'relative',
    },
    fieldIcon: {
        position: 'absolute',
        right: 15,
        bottom: 18,
    },
    addBtnSmall: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.primary,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 8,
    },
    addBtnText: {
        fontSize: 10,
        fontWeight: '900',
        color: Colors.white,
        marginLeft: 4,
    },
    chipGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
    },
    badge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F0F4F8',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: 'rgba(0, 53, 148, 0.05)',
    },
    badgeText: {
        fontSize: 14,
        fontWeight: '700',
        color: Colors.primary,
        marginRight: 8,
    },
    badgeRemove: {
        padding: 2,
    },
    emptyContainer: {
        paddingVertical: 10,
        alignItems: 'center',
    },
    emptyText: {
        fontSize: 13,
        color: Colors.textLight,
        fontWeight: '500',
        fontStyle: 'italic',
    },
    categoryScroll: {
        marginBottom: 15,
    },
    categoryTab: {
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 12,
        backgroundColor: '#F8F9FB',
        marginRight: 10,
        borderWidth: 1,
        borderColor: 'rgba(0,0,0,0.03)',
    },
    categoryTabActive: {
        backgroundColor: Colors.primary,
        borderColor: Colors.primary,
    },
    categoryTabText: {
        fontSize: 12,
        fontWeight: '800',
        color: Colors.textLight,
    },
    categoryTabTextActive: {
        color: Colors.white,
    },
    dropZone: {
        height: 120,
        borderWidth: 2,
        borderColor: '#EDF1F7',
        borderRadius: 16,
        borderStyle: 'dashed',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#FAFBFC',
    },
    dropTitle: {
        fontSize: 14,
        fontWeight: '800',
        color: Colors.primary,
        marginTop: 10,
    },
    dropSubtitle: {
        fontSize: 10,
        color: Colors.textLight,
        fontWeight: '700',
        marginTop: 4,
    },
    statusGrid: {
        flexDirection: 'row',
        gap: 10,
    },
    statusItem: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#F8F9FB',
        paddingVertical: 15,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: 'rgba(0,0,0,0.03)',
    },
    statusActive: {
        backgroundColor: Colors.primary,
        borderColor: Colors.primary,
        ...Shadows.default,
        shadowColor: Colors.primary,
    },
    statusLabel: {
        fontSize: 11,
        fontWeight: '800',
        color: Colors.textLight,
        marginTop: 6,
    },
    statusLabelActive: {
        color: Colors.white,
    },
    submitBtn: {
        height: 64,
        borderRadius: 20,
        backgroundColor: Colors.primary,
        ...Shadows.default,
        shadowColor: Colors.primary,
        shadowOpacity: 0.3,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: Colors.white,
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
        padding: 30,
        paddingBottom: 50,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 25,
    },
    modalHeaderTitle: {
        fontSize: 20,
        fontWeight: '900',
        color: Colors.primary,
    },
    modalInput: {
        backgroundColor: '#F5F7FA',
        borderRadius: 16,
        padding: 18,
        fontSize: 16,
        fontWeight: '600',
        color: Colors.primary,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: '#E8EDF2',
    },
    modalActionBtn: {
        backgroundColor: Colors.primary,
        height: 60,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        ...Shadows.default,
    },
    modalActionText: {
        fontSize: 14,
        fontWeight: '900',
        color: Colors.white,
        letterSpacing: 1,
    }
});

export default DashboardScreen;

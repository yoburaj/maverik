import { useNavigation } from '@react-navigation/native';
import { Image } from 'expo-image';
import * as Sharing from 'expo-sharing';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Dimensions,
    FlatList,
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
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { getDBConnection, getProjectFiles, getProjects, getProjectEmployees } from '../api/database';
import { Colors, Shadows } from '../styles/theme';

const { width, height } = Dimensions.get('window');

const HistoryScreen = () => {
    const navigation = useNavigation<any>();
    const [projects, setProjects] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [isFilterVisible, setIsFilterVisible] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    // Detail Modal State
    const [selectedProject, setSelectedProject] = useState<any | null>(null);
    const [isDetailVisible, setIsDetailVisible] = useState(false);

    // File Preview State
    const [previewVisible, setPreviewVisible] = useState(false);
    const [previewUri, setPreviewUri] = useState<string | null>(null);
    const [previewName, setPreviewName] = useState('');
    const [previewType, setPreviewType] = useState('other');

    // Filter State
    const [filterIncharge, setFilterIncharge] = useState('');
    const [filterCompany, setFilterCompany] = useState('');
    const [filterLocation, setFilterLocation] = useState('');
    const [filterMonth, setFilterMonth] = useState(''); // '01' to '12'

    const months = [
        { label: 'ALL', value: '' },
        { label: 'JAN', value: '01' },
        { label: 'FEB', value: '02' },
        { label: 'MAR', value: '03' },
        { label: 'APR', value: '04' },
        { label: 'MAY', value: '05' },
        { label: 'JUN', value: '06' },
        { label: 'JUL', value: '07' },
        { label: 'AUG', value: '08' },
        { label: 'SEP', value: '09' },
        { label: 'OCT', value: '10' },
        { label: 'NOV', value: '11' },
        { label: 'DEC', value: '12' },
    ];

    const loadProjects = async (filters?: any) => {
        setLoading(true);
        try {
            const db = await getDBConnection();
            const data: any[] = await getProjects(db, filters);

            // Fetch files and employees for each project
            const projectsWithDetails = await Promise.all(data.map(async (project) => {
                const files = await getProjectFiles(db, project.id);
                const employees = await getProjectEmployees(db, project.id);
                return { ...project, files, employees };
            }));

            setProjects(projectsWithDetails);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleDownload = async (fileUri: string, fileName: string) => {
        const isImage = fileName.match(/\.(jpg|jpeg|png|gif|webp)$/i);

        if (isImage) {
            setPreviewUri(fileUri);
            setPreviewName(fileName);
            setPreviewType('image');
            setPreviewVisible(true);
            return;
        }

        // For PDF, Excel, and others, use OS Native View
        try {
            const isAvailable = await Sharing.isAvailableAsync();
            if (!isAvailable) {
                Alert.alert("System Error", "Secure archive terminal is unavailable.");
                return;
            }
            await Sharing.shareAsync(fileUri, {
                mimeType: 'application/octet-stream',
                dialogTitle: `Preview: ${fileName}`
            });
        } catch (error) {
            console.error(error);
            Alert.alert("Access Denied", "Failed to retrieve the local asset.");
        }
    };

    useEffect(() => {
        const filters = {
            name: searchQuery,
            incharge: filterIncharge,
            company: filterCompany,
            location: filterLocation,
            month: filterMonth
        };
        loadProjects(filters);
    }, [searchQuery]);

    const applyFilters = () => {
        const filters = {
            name: searchQuery,
            incharge: filterIncharge,
            company: filterCompany,
            location: filterLocation,
            month: filterMonth
        };
        loadProjects(filters);
        setIsFilterVisible(false);
    };

    const clearFilters = () => {
        setFilterIncharge('');
        setFilterCompany('');
        setFilterLocation('');
        setFilterMonth('');
        loadProjects({ name: searchQuery });
        setIsFilterVisible(false);
    };

    const renderProjectItem = ({ item }: { item: any }) => (
        <TouchableOpacity 
            style={styles.projectCard} 
            activeOpacity={0.8}
            onPress={() => navigation.navigate('HistoryDetail', { project: item })}
        >
            <View style={styles.cardHeader}>
                <Text style={styles.projectName}>{item.name}</Text>
                <Icon name="chevron-right" size={24} color={Colors.border} />
            </View>

            <View style={styles.infoRow}>
                <View style={styles.infoLabelContainer}>
                    <Text style={styles.infoLabel}>INCHARGE:</Text>
                    <Text style={styles.infoValue}>{item.incharge}</Text>
                </View>
            </View>

            <View style={styles.infoRow}>
                <View style={styles.infoLabelContainer}>
                    <Text style={styles.infoLabel}>SITE NAME:</Text>
                    <Text style={styles.infoValue}>{item.company || 'N/A'}</Text>
                </View>
            </View>

            <View style={styles.infoRow}>
                <View style={styles.infoLabelContainer}>
                    <Text style={styles.infoLabel}>LOCATION:</Text>
                    <Text style={styles.infoValue}>{item.location || 'N/A'}</Text>
                </View>
            </View>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor="#002D72" />

            {/* Premium Header */}
            <View style={styles.header}>
                <View style={styles.headerTop}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                        <Icon name="arrow-left" size={24} color={Colors.white} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Field Archives</Text>
                    <View style={{ width: 40 }} />
                </View>

                <View style={styles.searchContainer}>
                    <View style={styles.searchBar}>
                        <Icon name="magnify" size={20} color={Colors.textLight} />
                        <TextInput
                            style={styles.searchInput}
                            placeholder="Search by project name..."
                            placeholderTextColor={Colors.hold}
                            value={searchQuery}
                            onChangeText={setSearchQuery}
                        />
                    </View>
                    <TouchableOpacity onPress={() => setIsFilterVisible(true)} style={styles.filterBtn}>
                        <Icon name="tune" size={22} color={Colors.primary} />
                        {(filterIncharge || filterCompany || filterLocation || filterMonth) && <View style={styles.filterDot} />}
                    </TouchableOpacity>
                </View>
            </View>

            <KeyboardAvoidingView 
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
            >
                <View style={styles.content}>
                    {loading ? (
                        <View style={styles.center}>
                            <ActivityIndicator size="large" color={Colors.primary} />
                            <Text style={styles.loadingText}>Retreiving archives...</Text>
                        </View>
                    ) : projects.length === 0 ? (
                        <View style={styles.center}>
                            <View style={styles.emptyIconContainer}>
                                <Icon name="database-search-outline" size={60} color={Colors.border} />
                            </View>
                            <Text style={styles.emptyTitle}>No Records Found</Text>
                            <Text style={styles.emptySub}>Adjust your search or filters to find specific logs.</Text>
                            {(searchQuery || filterIncharge || filterCompany || filterLocation || filterMonth) && (
                                <TouchableOpacity style={styles.resetSearchBtn} onPress={clearFilters}>
                                    <Text style={styles.resetSearchText}>Clear All Filters</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    ) : (
                        <FlatList
                            data={projects}
                            renderItem={renderProjectItem}
                            keyExtractor={(item) => item.id.toString()}
                            contentContainerStyle={styles.listContainer}
                            showsVerticalScrollIndicator={false}
                        />
                    )}
                </View>
            </KeyboardAvoidingView>

            {/* Image Preview Modal */}
            <Modal visible={previewVisible} animationType="fade" transparent>
                <View style={styles.previewOverlay}>
                    <View style={styles.previewContainer}>
                        <View style={styles.previewHeader}>
                            <Text style={styles.previewTitle} numberOfLines={1}>{previewName}</Text>
                            <TouchableOpacity onPress={() => setPreviewVisible(false)} style={styles.previewClose}>
                                <Icon name="close" size={24} color={Colors.white} />
                            </TouchableOpacity>
                        </View>
                        <View style={styles.previewBody}>
                            {previewType === 'image' && previewUri && (
                                <Image
                                    source={{ uri: previewUri }}
                                    style={styles.previewImage}
                                    contentFit="contain"
                                />
                            )}
                        </View>
                        <TouchableOpacity style={styles.externalOpenBtn} onPress={() => {
                            setPreviewVisible(false);
                            if (previewUri) Sharing.shareAsync(previewUri);
                        }}>
                            <Icon name="open-in-new" size={20} color={Colors.white} />
                            <Text style={styles.externalOpenText}>OPEN IN SYSTEM VIEWER</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            {/* Project Details Modal */}
            <Modal visible={isDetailVisible} animationType="slide" transparent>
                <View style={styles.filterOverlay}>
                    <View style={styles.detailContent}>
                        <View style={styles.modalIndicator} />
                        <View style={styles.filterHeader}>
                            <Text style={styles.filterTitle}>Log Details</Text>
                            <TouchableOpacity onPress={() => setIsDetailVisible(false)} style={styles.closeBtn}>
                                <Icon name="close" size={22} color={Colors.text} />
                            </TouchableOpacity>
                        </View>

                        {selectedProject && (
                            <ScrollView style={styles.filterBody} showsVerticalScrollIndicator={false}>
                                <View style={styles.detailCard}>
                                    <Text style={styles.detailLabel}>PROJECT NAME</Text>
                                    <Text style={styles.detailValue}>{selectedProject.name}</Text>
                                </View>

                                <View style={styles.detailRow}>
                                    <View style={[styles.detailCard, { flex: 1, marginRight: 10 }]}>
                                        <Text style={styles.detailLabel}>LOG OFFICER</Text>
                                        <Text style={styles.detailValue}>{selectedProject.incharge}</Text>
                                    </View>
                                    <View style={[styles.detailCard, { flex: 1 }]}>
                                        <Text style={styles.detailLabel}>SITE CLIENT</Text>
                                        <Text style={styles.detailValue}>{selectedProject.company || 'N/A'}</Text>
                                    </View>
                                </View>

                                <View style={styles.detailCard}>
                                    <Text style={styles.detailLabel}>DEPLOYMENT LOCATION</Text>
                                    <Text style={styles.detailValue}>{selectedProject.location || 'N/A'}</Text>
                                </View>

                                <View style={styles.detailCard}>
                                    <View style={styles.personnelHeader}>
                                        <Text style={styles.detailLabel}>PERSONNEL ROSTER</Text>
                                        <View style={styles.countBadge}>
                                            <Text style={styles.countText}>{selectedProject.employees?.length || 0}</Text>
                                        </View>
                                    </View>
                                    <View style={styles.personnelList}>
                                        {selectedProject.employees && selectedProject.employees.length > 0 ? (
                                            selectedProject.employees.map((emp: any, index: number) => (
                                                <View key={emp.id} style={styles.personnelItem}>
                                                    <View style={styles.personnelDot} />
                                                    <Text style={styles.personnelName}>{emp.name}</Text>
                                                </View>
                                            ))
                                        ) : (
                                            <Text style={styles.emptyPersonnel}>No personnel recorded for this log.</Text>
                                        )}
                                    </View>
                                </View>

                                {selectedProject.remarks ? (
                                    <View style={styles.detailCard}>
                                        <Text style={styles.detailLabel}>FIELD REMARKS</Text>
                                        <Text style={styles.remarksText}>{selectedProject.remarks}</Text>
                                    </View>
                                ) : null}

                                <View style={{ height: 40 }} />
                            </ScrollView>
                        )}
                    </View>
                </View>
            </Modal>

            {/* Premium Filter Modal */}
            <Modal visible={isFilterVisible} animationType="slide" transparent>
                <View style={styles.filterOverlay}>
                    <KeyboardAvoidingView 
                        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                        style={styles.filterContent}
                    >
                        <View style={styles.modalIndicator} />
                        <View style={styles.filterHeader}>
                            <Text style={styles.filterTitle}>Advanced Filtering</Text>
                            <TouchableOpacity onPress={() => setIsFilterVisible(false)} style={styles.closeBtn}>
                                <Icon name="close" size={22} color={Colors.text} />
                            </TouchableOpacity>
                        </View>

                        <ScrollView style={styles.filterBody} showsVerticalScrollIndicator={false}>
                            <Text style={styles.filterLabel}>INCHARGE NAME</Text>
                            <TextInput
                                style={styles.filterInput}
                                value={filterIncharge}
                                onChangeText={setFilterIncharge}
                                placeholder="Search personnel..."
                                placeholderTextColor={Colors.hold}
                            />

                            <Text style={styles.filterLabel}>COMPANY / CLIENT</Text>
                            <TextInput
                                style={styles.filterInput}
                                value={filterCompany}
                                onChangeText={setFilterCompany}
                                placeholder="Search organization..."
                                placeholderTextColor={Colors.hold}
                            />

                            <Text style={styles.filterLabel}>SITE LOCATION</Text>
                            <TextInput
                                style={styles.filterInput}
                                value={filterLocation}
                                onChangeText={setFilterLocation}
                                placeholder="Search city or site..."
                                placeholderTextColor={Colors.hold}
                            />

                            <Text style={styles.filterLabel}>ARCHIVE MONTH</Text>
                            <View style={styles.monthGrid}>
                                {months.map((m) => (
                                    <TouchableOpacity
                                        key={m.label}
                                        style={[styles.monthItem, filterMonth === m.value && styles.monthActive]}
                                        onPress={() => setFilterMonth(m.value)}
                                    >
                                        <Text style={[styles.monthText, filterMonth === m.value && styles.monthTextActive]}>
                                            {m.label}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                            <View style={{ height: 20 }} />
                        </ScrollView>

                        <View style={styles.filterFooter}>
                            <TouchableOpacity style={styles.clearBtn} onPress={clearFilters}>
                                <Text style={styles.clearText}>RESET</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.applyBtn} onPress={applyFilters}>
                                <Text style={styles.applyText}>APPLY FILTERS</Text>
                            </TouchableOpacity>
                        </View>
                    </KeyboardAvoidingView>
                </View>
            </Modal>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8FAFC',
    },
    header: {
        backgroundColor: '#002D72',
        paddingTop: 10,
        paddingBottom: 25,
        paddingHorizontal: 20,
        borderBottomLeftRadius: 30,
        borderBottomRightRadius: 30,
        ...Shadows.default,
        shadowColor: '#000',
        shadowOpacity: 0.2,
    },
    headerTop: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 20,
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: '900',
        color: Colors.white,
        letterSpacing: 1,
    },
    backBtn: {
        width: 40,
        height: 40,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(255,255,255,0.1)',
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    searchBar: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.white,
        borderRadius: 15,
        paddingHorizontal: 15,
        height: 50,
    },
    searchInput: {
        flex: 1,
        marginLeft: 10,
        fontSize: 14,
        color: Colors.text,
        fontWeight: '400',
    },
    filterBtn: {
        width: 50,
        height: 50,
        borderRadius: 15,
        backgroundColor: Colors.white,
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
    },
    filterDot: {
        position: 'absolute',
        top: 12,
        right: 12,
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: Colors.accent,
        borderWidth: 2,
        borderColor: Colors.white,
    },
    content: {
        flex: 1,
    },
    listContainer: {
        padding: 20,
        paddingTop: 25,
    },
    projectCard: {
        backgroundColor: Colors.white,
        borderRadius: 24,
        padding: 20,
        marginBottom: 16,
        ...Shadows.default,
        shadowOpacity: 0.06,
        borderWidth: 1,
        borderColor: '#F1F5F9',
        overflow: 'hidden',
    },
    cardAccent: {
        position: 'absolute',
        left: 0,
        top: 0,
        bottom: 0,
        width: 4,
        backgroundColor: Colors.primary,
        opacity: 0.8,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    typeBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 8,
    },
    typeText: {
        fontSize: 10,
        fontWeight: '900',
        letterSpacing: 0.5,
    },
    dateText: {
        fontSize: 11,
        color: Colors.hold,
        fontWeight: '700',
    },
    projectName: {
        fontSize: 18,
        fontWeight: '900',
        color: Colors.primary,
        flex: 1,
    },
    infoRow: {
        marginTop: 12,
    },
    infoLabelContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    infoLabel: {
        fontSize: 10,
        fontWeight: '900',
        color: Colors.textLight,
        width: 80,
    },
    infoValue: {
        fontSize: 13,
        fontWeight: '600',
        color: Colors.text,
        flex: 1,
    },
    infoGrid: {
        flexDirection: 'row',
        gap: 15,
        marginBottom: 15,
    },
    infoItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F8FAFC',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
        maxWidth: '45%',
    },
    infoText: {
        fontSize: 11,
        color: Colors.textLight,
        marginLeft: 6,
        fontWeight: '600',
    },
    fileSection: {
        marginTop: 15,
        paddingTop: 15,
        borderTopWidth: 1,
        borderTopColor: '#F1F5F9',
    },
    fileHeader: {
        marginBottom: 8,
    },
    fileCountText: {
        fontSize: 10,
        fontWeight: '900',
        color: Colors.textLight,
        letterSpacing: 1,
    },
    fileGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    fileChip: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F0F7FF',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#E1EFFF',
    },
    fileName: {
        fontSize: 12,
        fontWeight: '700',
        color: Colors.primary,
        marginHorizontal: 8,
        maxWidth: 120,
    },
    fileCat: {
        fontSize: 9,
        fontWeight: '800',
        color: Colors.textLight,
        textTransform: 'uppercase',
    },
    cardFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: 15,
        borderTopWidth: 1,
        borderTopColor: '#F8FAFC',
    },
    statusTag: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 20,
    },
    statusDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        marginRight: 8,
    },
    statusLabel: {
        fontSize: 10,
        fontWeight: '800',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    center: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 40,
    },
    loadingText: {
        marginTop: 15,
        fontSize: 14,
        color: Colors.textLight,
        fontWeight: '600',
    },
    emptyIconContainer: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: '#F1F5F9',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 20,
    },
    emptyTitle: {
        fontSize: 18,
        fontWeight: '900',
        color: Colors.primary,
        marginBottom: 8,
    },
    emptySub: {
        fontSize: 14,
        color: Colors.textLight,
        textAlign: 'center',
        lineHeight: 20,
        marginBottom: 25,
    },
    resetSearchBtn: {
        paddingHorizontal: 20,
        paddingVertical: 12,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: Colors.primary,
    },
    resetSearchText: {
        color: Colors.primary,
        fontWeight: '900',
        fontSize: 14,
    },
    previewOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 5, 15, 0.95)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    previewContainer: {
        width: width,
        height: height,
        paddingTop: 50,
    },
    previewHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        marginBottom: 20,
    },
    previewTitle: {
        fontSize: 16,
        fontWeight: '800',
        color: Colors.white,
        flex: 1,
        marginRight: 20,
    },
    previewClose: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.1)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    previewBody: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    previewImage: {
        width: width,
        height: height * 0.7,
    },
    externalOpenBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.primary,
        marginHorizontal: 40,
        marginBottom: 60,
        paddingVertical: 18,
        borderRadius: 16,
        gap: 12,
    },
    externalOpenText: {
        color: Colors.white,
        fontWeight: '900',
        fontSize: 14,
        letterSpacing: 1,
    },
    filterOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 20, 50, 0.7)',
        justifyContent: 'flex-end',
    },
    filterContent: {
        backgroundColor: Colors.white,
        borderTopLeftRadius: 36,
        borderTopRightRadius: 36,
        maxHeight: '85%',
        paddingBottom: 40,
    },
    modalIndicator: {
        width: 40,
        height: 5,
        backgroundColor: '#E2E8F0',
        borderRadius: 3,
        alignSelf: 'center',
        marginTop: 15,
    },
    filterHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 25,
        paddingTop: 10,
    },
    filterTitle: {
        fontSize: 22,
        fontWeight: '900',
        color: Colors.primary,
    },
    closeBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#F1F5F9',
        alignItems: 'center',
        justifyContent: 'center',
    },
    filterBody: {
        paddingHorizontal: 25,
    },
    filterLabel: {
        fontSize: 11,
        fontWeight: '900',
        color: Colors.textLight,
        letterSpacing: 1.2,
        marginBottom: 10,
        marginTop: 20,
    },
    filterInput: {
        backgroundColor: '#F8FAFC',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: 14,
        padding: 15,
        fontSize: 15,
        color: Colors.text,
        fontWeight: '400',
    },
    monthGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    monthItem: {
        width: '23%',
        paddingVertical: 12,
        borderRadius: 12,
        backgroundColor: '#F8FAFC',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    monthActive: {
        backgroundColor: Colors.primary,
        borderColor: Colors.primary,
    },
    monthText: {
        fontSize: 12,
        fontWeight: '800',
        color: Colors.textLight,
    },
    monthTextActive: {
        color: Colors.white,
    },
    filterFooter: {
        flexDirection: 'row',
        padding: 25,
        gap: 12,
        borderTopWidth: 1,
        borderTopColor: '#F1F5F9',
        marginTop: 20,
    },
    clearBtn: {
        flex: 1,
        height: 56,
        borderRadius: 16,
        borderWidth: 2,
        borderColor: '#E2E8F0',
        alignItems: 'center',
        justifyContent: 'center',
    },
    clearText: {
        color: Colors.textLight,
        fontWeight: '900',
        letterSpacing: 1,
    },
    applyBtn: {
        flex: 2,
        height: 56,
        backgroundColor: Colors.primary,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        ...Shadows.default,
    },
    applyText: {
        color: Colors.white,
        fontWeight: '900',
        letterSpacing: 1,
    },
    detailContent: {
        backgroundColor: Colors.white,
        borderTopLeftRadius: 36,
        borderTopRightRadius: 36,
        height: '92%',
    },
    detailCard: {
        backgroundColor: '#F8FAFC',
        borderRadius: 18,
        padding: 20,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    detailLabel: {
        fontSize: 10,
        fontWeight: '900',
        color: Colors.textLight,
        letterSpacing: 1,
        marginBottom: 6,
    },
    detailValue: {
        fontSize: 16,
        fontWeight: '700',
        color: Colors.primary,
    },
    detailRow: {
        flexDirection: 'row',
        marginBottom: 8,
    },
    personnelHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#E2E8F0',
        paddingBottom: 10,
    },
    countBadge: {
        backgroundColor: Colors.primary,
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
    },
    countText: {
        color: Colors.white,
        fontSize: 12,
        fontWeight: '900',
    },
    personnelList: {
        gap: 12,
    },
    personnelItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.white,
        padding: 12,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#EDF2F7',
    },
    personnelDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: Colors.primary,
        marginRight: 12,
    },
    personnelName: {
        fontSize: 14,
        fontWeight: '700',
        color: Colors.text,
    },
    emptyPersonnel: {
        fontSize: 13,
        color: Colors.hold,
        fontStyle: 'italic',
        textAlign: 'center',
        padding: 20,
    },
    remarksText: {
        fontSize: 14,
        color: Colors.text,
        lineHeight: 22,
        fontWeight: '500',
    }
});

export default HistoryScreen;

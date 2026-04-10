import { useNavigation, useRoute } from '@react-navigation/native';
import React, { useState } from 'react';
import { Alert, Dimensions, Image, KeyboardAvoidingView, Modal, Platform, ScrollView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import * as ImagePicker from 'expo-image-picker';
import * as Sharing from 'expo-sharing';
import { 
    getDBConnection, 
    getProjects, 
    getProjectFiles, 
    getProjectEmployees,
    saveProject,
    getDashboardStats
} from '../api/database';
import { Colors, Shadows } from '../styles/theme';

const { width } = Dimensions.get('window');

const DashboardTypeCard = ({ title, description, icon, type, onPress, badge, badgeColor }: any) => (
    <TouchableOpacity style={styles.card} onPress={() => onPress(type)} activeOpacity={0.8}>
        <View style={styles.cardInner}>
            <View style={[styles.iconContainer, { backgroundColor: type === 'Service' ? '#E8F5E9' : type === 'Office' ? '#E3F2FD' : '#FFF3E0' }]}>
                <Icon
                    name={icon}
                    size={32}
                    color={type === 'Service' ? '#2E7D32' : type === 'Office' ? '#1976D2' : '#E65100'}
                />
            </View>
            <View style={styles.cardMain}>
                <View style={styles.cardTitleRow}>
                    <Text style={styles.cardTitle}>{title}</Text>
                    {badge && (
                        <View style={[styles.badge, { backgroundColor: badgeColor || Colors.primary }]}>
                            <Text style={styles.badgeText}>{badge.toUpperCase()}</Text>
                        </View>
                    )}
                </View>
                <Text style={styles.cardDescription}>{description}</Text>
            </View>
            <View style={styles.arrowContainer}>
                <Icon name="arrow-right-circle" size={28} color={Colors.primary} />
            </View>
        </View>
    </TouchableOpacity>
);

const DashboardSelectionScreen = () => {
    const navigation = useNavigation<any>();
    const route = useRoute<any>();
    const rawName = route.params?.username || 'Operator';
    const displayName = rawName.charAt(0).toUpperCase() + rawName.slice(1).toLowerCase();
    const insets = useSafeAreaInsets();
    const [activeTab, setActiveTab] = useState('dashboard');
    const [historyLogs, setHistoryLogs] = useState<any[]>([]);
    const [loadingHistory, setLoadingHistory] = useState(false);

    // Stats State
    const [stats, setStats] = useState({
        total: 0,
        finished: 0,
        ongoing: 0
    });

    // History Filters
    const [historySearch, setHistorySearch] = useState('');
    const [historyFilterType, setHistoryFilterType] = useState('All');
    const [showFilterModal, setShowFilterModal] = useState(false);
    const [timeRange, setTimeRange] = useState('Any');
    const [advFilters, setAdvFilters] = useState({
        company: '',
        location: '',
        incharge: '',
        day: '',
        month: '',
        year: '',
        startDate: '',
        endDate: ''
    });

    const [profileImage, setProfileImage] = useState<string | null>(null);

    const pickProfileImage = async () => {
        Alert.alert(
            "Terminal Identity",
            "Update authorized operator avatar?",
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Camera",
                    onPress: async () => {
                        const { status } = await ImagePicker.requestCameraPermissionsAsync();
                        if (status !== 'granted') return Alert.alert("Security Denied", "Camera access required.");
                        const result = await ImagePicker.launchCameraAsync({
                            allowsEditing: true,
                            aspect: [1, 1],
                            quality: 0.5,
                        });
                        if (!result.canceled) setProfileImage(result.assets[0].uri);
                    }
                },
                {
                    text: "Gallery",
                    onPress: async () => {
                        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
                        if (status !== 'granted') return Alert.alert("Security Denied", "Library access required.");
                        const result = await ImagePicker.launchImageLibraryAsync({
                            allowsEditing: true,
                            aspect: [1, 1],
                            quality: 0.5,
                        });
                        if (!result.canceled) setProfileImage(result.assets[0].uri);
                    }
                }
            ]
        );
    };

    const navigateToDashboard = (type: string) => {
        navigation.navigate('Dashboard', { type });
    };

    const loadHistoryData = async (search = historySearch, type = historyFilterType, filters = advFilters, range = timeRange) => {
        setLoadingHistory(true);
        try {
            const db = await getDBConnection();
            const projectFilters: any = {};
            if (search) projectFilters.name = search;
            if (type !== 'All') projectFilters.type = type;

            // Time range mapping
            if (range !== 'Any') {
                const mapping: any = {
                    'Today': 'today',
                    'Last Week': 'lastWeek',
                    'Last Month': 'lastMonth',
                    'Last Year': 'lastYear'
                };
                projectFilters.timeRange = mapping[range];
            }

            // Apply advanced filters
            if (filters.company) projectFilters.company = filters.company;
            if (filters.location) projectFilters.location = filters.location;
            if (filters.incharge) projectFilters.incharge = filters.incharge;
            if (filters.day) projectFilters.day = filters.day;
            if (filters.month) projectFilters.month = filters.month;
            if (filters.year) projectFilters.year = filters.year;

            // Custom date range
            if (range === 'Custom') {
                projectFilters.timeRange = 'custom';
                projectFilters.startDate = filters.startDate;
                projectFilters.endDate = filters.endDate;
            }

            const projects: any[] = await getProjects(db, projectFilters);

            const fullLogs = await Promise.all(projects.map(async (p: any) => {
                const files = await getProjectFiles(db, p.id);
                const employees = await getProjectEmployees(db, p.id);
                return { ...p, files, employees };
            }));

            setHistoryLogs(fullLogs);

            // Update Stats for Dashboard
            const finished = fullLogs.filter(l => l.status === 'Completed').length;
            const ongoing = fullLogs.filter(l => l.status === 'In Progress').length;
            setStats({
                total: fullLogs.length,
                finished,
                ongoing
            });
        } catch (error) {
            console.error(error);
        } finally {
            setLoadingHistory(false);
        }
    };

    React.useEffect(() => {
        loadHistoryData();
    }, [activeTab]);

    const handleDownload = async (fileUri: string, fileName: string) => {
        try {
            const isAvailable = await Sharing.isAvailableAsync();
            if (!isAvailable) {
                Alert.alert("System Error", "Sharing/Download terminal is unavailable on this device.");
                return;
            }
            await Sharing.shareAsync(fileUri, { mimeType: 'application/octet-stream', dialogTitle: `Archive Access: ${fileName}` });
        } catch (error) {
            console.error(error);
            Alert.alert("Process Error", "Failed to retrieve local archive.");
        }
    };

    const applyAdvFilters = () => {
        setShowFilterModal(false);
        // If start or end date is selected, auto-switch timeRange to Custom
        const newRange = (advFilters.startDate || advFilters.endDate) ? 'Custom' : timeRange;
        if (advFilters.startDate || advFilters.endDate) setTimeRange('Custom');
        loadHistoryData(historySearch, historyFilterType, advFilters, newRange);
    };

    const resetAdvFilters = () => {
        const reset = { company: '', location: '', incharge: '', day: '', month: '', year: '', startDate: '', endDate: '' };
        setAdvFilters(reset);
        setTimeRange('Any');
        setShowFilterModal(false);
        loadHistoryData(historySearch, historyFilterType, reset, 'Any');
    };

    const loadDashStats = async () => {
        try {
            const db = await getDBConnection();
            const dashStats = await getDashboardStats(db);
            setStats(dashStats);
        } catch (error) {
            console.error(error);
        }
    };

    React.useEffect(() => {
        loadDashStats();
    }, []);

    const renderDashboard = () => (
        <View style={styles.dashboardView}>
            {/* Professional Command Header */}
            <View style={styles.commandHeader}>
                <Text style={styles.commandSub}>AUTHORIZED OPERATOR SESSION</Text>
                <Text style={styles.commandUser}>{displayName.toUpperCase()}</Text>
            </View>

            {/* Performance Snapshot Grid (Interactive) */}
            <View style={styles.metricsBar}>
                <TouchableOpacity
                    style={styles.metricItem}
                    onPress={() => setActiveTab('history')}
                >
                    <Text style={styles.metricVal}>{stats.total}</Text>
                    <Text style={styles.metricLabel}>TOTAL ARCHIVE</Text>
                </TouchableOpacity>
                <View style={styles.metricDivider} />
                <TouchableOpacity
                    style={styles.metricItem}
                    onPress={() => setActiveTab('history')}
                >
                    <Text style={[styles.metricVal, { color: '#2E7D32' }]}>{stats.finished}</Text>
                    <Text style={styles.metricLabel}>VERIFIED</Text>
                </TouchableOpacity>
                <View style={styles.metricDivider} />
                <TouchableOpacity
                    style={styles.metricItem}
                    onPress={() => setActiveTab('history')}
                >
                    <Text style={[styles.metricVal, { color: '#E65100' }]}>{stats.ongoing}</Text>
                    <Text style={styles.metricLabel}>ACTIVE FIELD</Text>
                </TouchableOpacity>
            </View>

            {/* Terminal Operational Map */}
            <View style={styles.flowSection}>
                <Text style={styles.flowHeading}>OPERATIONAL PROTOCOL JOURNEY</Text>
                <View style={styles.workflowRoadmap}>
                    <View style={styles.roadmapNode}>
                        <View style={[styles.nodeIcon, { backgroundColor: '#F0F4FF' }]}><Icon name="layers-search" size={16} color={Colors.primary} /></View>
                        <Text style={styles.nodeText}>UNIT SELECTION</Text>
                    </View>
                    <View style={styles.roadmapLine} />
                    <View style={styles.roadmapNode}>
                        <View style={[styles.nodeIcon, { backgroundColor: '#F0FFF4' }]}><Icon name="form-select" size={16} color="#2F855A" /></View>
                        <Text style={styles.nodeText}>DATA CAPTURE</Text>
                    </View>
                    <View style={styles.roadmapLine} />
                    <View style={styles.roadmapNode}>
                        <View style={[styles.nodeIcon, { backgroundColor: '#FFF5F0' }]}><Icon name="database-check" size={16} color="#C05621" /></View>
                        <Text style={styles.nodeText}>ARCHIVE SYNC</Text>
                    </View>
                </View>
            </View>

            {/* Mission Profile Block */}
            <View style={styles.infoSection}>
                <Text style={styles.infoTitle}>MISSION PROFILE</Text>
                <View style={styles.missionCard}>
                    <View style={styles.missionHeader}>
                        <View style={styles.missionIconBox}>
                            <Icon name="satellite-variant" size={24} color={Colors.primary} />
                        </View>
                        <View style={styles.missionHeaderText}>
                            <Text style={styles.missionTitle}>MAVERIK CONNECT</Text>
                            <Text style={styles.missionSub}>FIELD INTELLIGENCE SUITE</Text>
                        </View>
                    </View>
                    <Text style={styles.missionText}>
                        A mission-critical terminal engineered for high-fidelity site deployment and personnel tracking in zero-connectivity environments.
                    </Text>
                    <View style={styles.missionGrid}>
                        <View style={styles.missionGridItem}>
                            <Icon name="shield-lock-outline" size={20} color={Colors.primary} />
                            <Text style={styles.missionGridLabel}>SECURE ENGINE</Text>
                            <Text style={styles.missionGridVal}>SQL v4.0</Text>
                        </View>
                        <View style={styles.missionGridItem}>
                            <Icon name="sync-off" size={20} color={Colors.primary} />
                            <Text style={styles.missionGridLabel}>AUTONOMY</Text>
                            <Text style={styles.missionGridVal}>100% OFFLINE</Text>
                        </View>
                        <View style={styles.missionGridItem}>
                            <Icon name="file-account-outline" size={20} color={Colors.primary} />
                            <Text style={styles.missionGridLabel}>AUDIT READY</Text>
                            <Text style={styles.missionGridVal}>LIVE LOGS</Text>
                        </View>
                    </View>
                </View>
            </View>

            {/* Dashboard Activity Feed */}
            <View style={styles.dashboardFeed}>
                <View style={styles.feedHeader}>
                    <Text style={styles.feedTitle}>RECENT OPERATIONAL ACTIVITY</Text>
                    <TouchableOpacity onPress={() => setActiveTab('history')}>
                        <Text style={styles.viewAllText}>VIEW ARCHIVE</Text>
                    </TouchableOpacity>
                </View>

                {historyLogs.slice(0, 3).map((log) => (
                    <TouchableOpacity
                        key={log.id}
                        style={styles.feedItem}
                        onPress={() => setActiveTab('history')}
                    >
                        <View style={[styles.feedIcon, { backgroundColor: log.status === 'Completed' ? '#F0FFF4' : '#FFF5F0' }]}>
                            <Icon
                                name={log.status === 'Completed' ? 'check-circle' : 'clock-fast'}
                                size={18}
                                color={log.status === 'Completed' ? '#2F855A' : '#C05621'}
                            />
                        </View>
                        <View style={styles.feedContent}>
                            <Text style={styles.feedProjectName}>{log.name}</Text>
                            <Text style={styles.feedTime}>{new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {log.incharge}</Text>
                        </View>
                        <Icon name="chevron-right" size={20} color={Colors.border} />
                    </TouchableOpacity>
                ))}

                {historyLogs.length === 0 && (
                    <View style={styles.emptyFeed}>
                        <Icon name="sync-off" size={32} color={Colors.border} />
                        <Text style={styles.emptyFeedText}>No Field Logs recorded in local storage.</Text>
                    </View>
                )}
            </View>
        </View>
    );

    const renderTeams = () => (
        <View style={styles.teamsView}>
            <View style={styles.teamsHeader}>
                <Text style={styles.teamsTitle}>Unit Selection</Text>
                <Text style={styles.teamsSubtitle}>Initialize a new deployment log</Text>
            </View>

            <DashboardTypeCard
                title="Office Teams"
                type="Office"
                description="Administrative & logistics"
                icon="office-building"
                onPress={navigateToDashboard}
            />

            <DashboardTypeCard
                title="Service Teams"
                type="Service"
                description="Maintenance & inspection"
                icon="wrench"
                badge="Active"
                badgeColor="#E8F5E9"
                onPress={navigateToDashboard}
            />

            <DashboardTypeCard
                title="Project Teams"
                type="Project"
                description="Site operations & construction"
                icon="compass"
                onPress={navigateToDashboard}
            />
        </View>
    );

    const renderHistory = () => (
        <View style={styles.syncView}>
            <View style={styles.syncHeader}>
                <Text style={styles.syncTitle}>Field History</Text>
                <Text style={styles.syncSubtitle}>Manage pending and recorded field archives</Text>
            </View>

            <View style={styles.syncFilterBar}>
                <View style={styles.syncSearchRow}>
                    <View style={styles.syncSearchBar}>
                        <Icon name="magnify" size={20} color={Colors.textLight} />
                        <TextInput
                            style={styles.syncSearchInput}
                            placeholder="Search history..."
                            value={historySearch}
                            onChangeText={(t) => {
                                setHistorySearch(t);
                                loadHistoryData(t, historyFilterType);
                            }}
                        />
                    </View>
                    <TouchableOpacity
                        style={[styles.advFilterBtn, Object.values(advFilters).some(v => v !== '') && styles.advFilterBtnActive]}
                        onPress={() => setShowFilterModal(true)}
                    >
                        <Icon name="tune" size={24} color={Object.values(advFilters).some(v => v !== '') ? Colors.white : Colors.primary} />
                    </TouchableOpacity>
                </View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.syncFilterScroll}>
                    {['All', 'Office', 'Service', 'Project'].map((t) => (
                        <TouchableOpacity
                            key={t}
                            style={[styles.syncFilterChip, historyFilterType === t && styles.syncFilterChipActive]}
                            onPress={() => {
                                setHistoryFilterType(t);
                                loadHistoryData(historySearch, t, advFilters, timeRange);
                            }}
                        >
                            <Text style={[styles.syncFilterChipText, historyFilterType === t && styles.syncFilterChipActiveText]}>{t}</Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>

                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
                    {['Any', 'Today', 'Last Week', 'Last Month', 'Last Year', 'Custom'].map((r) => (
                        <TouchableOpacity
                            key={r}
                            style={[styles.syncFilterChip, timeRange === r && styles.syncFilterChipActive]}
                            onPress={() => {
                                setTimeRange(r);
                                if (r === 'Custom') setShowFilterModal(true);
                                else loadHistoryData(historySearch, historyFilterType, advFilters, r);
                            }}
                        >
                            <Text style={[styles.syncFilterChipText, timeRange === r && styles.syncFilterChipActiveText]}>{r}</Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>

            {/* Advanced Filter Modal */}
            <Modal visible={showFilterModal} animationType="slide" transparent>
                <View style={styles.modalOverlay}>
                    <KeyboardAvoidingView 
                        behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
                        style={styles.modalContent}
                    >
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>History Search</Text>
                            <TouchableOpacity onPress={() => setShowFilterModal(false)}>
                                <Icon name="close" size={24} color={Colors.text} />
                            </TouchableOpacity>
                        </View>

                        <ScrollView style={styles.modalScroll}>
                            <Text style={styles.filterGroupLabel}>LOG IDENTITY</Text>
                            <TextInput
                                style={styles.modalInput}
                                placeholder="Company Name"
                                value={advFilters.company}
                                onChangeText={(t) => setAdvFilters({ ...advFilters, company: t })}
                            />
                            <TextInput
                                style={styles.modalInput}
                                placeholder="Incharge Name"
                                value={advFilters.incharge}
                                onChangeText={(t) => setAdvFilters({ ...advFilters, incharge: t })}
                            />

                            <Text style={styles.filterGroupLabel}>DATE ARCHIVE (DD/MM/YYYY)</Text>
                            <View style={styles.dateFilterRow}>
                                <TextInput
                                    style={[styles.modalInput, { flex: 1, marginRight: 8 }]}
                                    placeholder="DD"
                                    maxLength={2}
                                    keyboardType="numeric"
                                    value={advFilters.day}
                                    onChangeText={(t) => setAdvFilters({ ...advFilters, day: t })}
                                />
                                <TextInput
                                    style={[styles.modalInput, { flex: 1, marginRight: 8 }]}
                                    placeholder="MM"
                                    maxLength={2}
                                    keyboardType="numeric"
                                    value={advFilters.month}
                                    onChangeText={(t) => setAdvFilters({ ...advFilters, month: t })}
                                />
                                <TextInput
                                    style={[styles.modalInput, { flex: 1.5 }]}
                                    placeholder="YYYY"
                                    maxLength={4}
                                    keyboardType="numeric"
                                    value={advFilters.year}
                                    onChangeText={(t) => setAdvFilters({ ...advFilters, year: t })}
                                />
                            </View>

                            <Text style={styles.filterGroupLabel}>CUSTOM PERIOD (YYYY-MM-DD)</Text>
                            <View style={styles.dateFilterRow}>
                                <TextInput
                                    style={[styles.modalInput, { flex: 1, marginRight: 8 }]}
                                    placeholder="From Date"
                                    value={advFilters.startDate}
                                    onChangeText={(t) => setAdvFilters({ ...advFilters, startDate: t })}
                                />
                                <TextInput
                                    style={[styles.modalInput, { flex: 1 }]}
                                    placeholder="To Date"
                                    value={advFilters.endDate}
                                    onChangeText={(t) => setAdvFilters({ ...advFilters, endDate: t })}
                                />
                            </View>
                            <View style={{ height: 20 }} />
                        </ScrollView>

                        <View style={styles.modalFooter}>
                            <TouchableOpacity style={styles.resetBtn} onPress={resetAdvFilters}>
                                <Text style={styles.resetBtnText}>RESET</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.applyBtn} onPress={applyAdvFilters}>
                                <Text style={styles.applyBtnText}>APPLY FILTERS</Text>
                            </TouchableOpacity>
                        </View>
                    </KeyboardAvoidingView>
                </View>
            </Modal>

            {loadingHistory ? (
                <View style={styles.loadingHistory}>
                    <Icon name="progress-clock" size={48} color={Colors.primary} />
                    <Text style={styles.syncWaitText}>Parsing Log Archives...</Text>
                </View>
            ) : historyLogs.length === 0 ? (
                <View style={styles.emptySync}>
                    <Icon name="history" size={72} color="#ECF0F1" />
                    <Text style={styles.emptySyncText}>No project records found in this timeframe.</Text>
                </View>
            ) : (
                historyLogs.map((log) => (
                    <TouchableOpacity 
                        key={log.id} 
                        style={styles.historyCard}
                        onPress={() => navigation.navigate('HistoryDetail', { project: log })}
                        activeOpacity={0.8}
                    >
                        <View style={styles.historyCardMain}>
                            <View style={styles.historyIconBox}>
                                <Icon
                                    name={log.type === 'Service' ? 'wrench' : log.type === 'Office' ? 'office-building' : 'briefcase-check'}
                                    size={24}
                                    color={Colors.primary}
                                />
                            </View>
                            <View style={styles.historyContent}>
                                <View style={styles.historyHeaderRow}>
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.historyProjectName}>{log.name}</Text>
                                        <Text style={styles.historyCompanyText}>{log.company || 'INTERNAL ASSET'}</Text>
                                    </View>
                                    <View style={[styles.historyStatusBadge, { backgroundColor: log.status === 'Completed' ? '#E8F5E9' : '#FFF3E0' }]}>
                                        <Text style={[styles.historyStatusText, { color: log.status === 'Completed' ? '#2E7D32' : '#E65100' }]}>{log.status.toUpperCase()}</Text>
                                    </View>
                                </View>
                                
                                <View style={styles.historyTagRow}>
                                    <View style={styles.historyTag}>
                                        <Icon name="account-tie" size={14} color={Colors.textLight} />
                                        <Text style={styles.historyTagText}>{log.incharge}</Text>
                                    </View>
                                    <View style={styles.historyTag}>
                                        <Icon name="map-marker" size={14} color={Colors.textLight} />
                                        <Text style={styles.historyTagText}>{log.location || 'N/A'}</Text>
                                    </View>
                                </View>
                                
                                <View style={styles.historyFooter}>
                                    <View style={styles.attachmentBrief}>
                                        <Icon name="paperclip" size={14} color={Colors.textLight} />
                                        <Text style={styles.attachmentBriefText}>{log.files?.length || 0} ATTACHMENTS</Text>
                                    </View>
                                    <View style={styles.viewDetailBtn}>
                                        <Text style={styles.viewDetailText}>VIEW DETAILS</Text>
                                        <Icon name="arrow-right" size={14} color={Colors.primary} />
                                    </View>
                                </View>
                            </View>
                        </View>
                    </TouchableOpacity>
                ))
            )}
            <View style={{ height: 40 }} />
        </View>
    );

    const renderProfile = () => (
        <ScrollView contentContainerStyle={styles.profileView} showsVerticalScrollIndicator={false}>
            <View style={styles.profileHeader}>
                <TouchableOpacity style={styles.profileAvatarBox} onPress={pickProfileImage} activeOpacity={0.8}>
                    {profileImage ? (
                        <Image source={{ uri: profileImage }} style={styles.profileImg} />
                    ) : (
                        <Icon name="account-tie" size={40} color={Colors.primary} />
                    )}
                    <View style={styles.editBadge}>
                        <Icon name="pencil" size={12} color={Colors.white} />
                    </View>
                </TouchableOpacity>
                <Text style={styles.profileName}>{displayName}</Text>
                <Text style={styles.profileRole}>AUTHENTICATED FIELD OPERATOR</Text>
            </View>

            {/* Corporate Summary */}
            <View style={styles.profileInfoSection}>
                <Text style={styles.profileSectionLabel}>GLOBAL HEADQUARTERS</Text>
                <View style={styles.hqCard}>
                    <Text style={styles.hqText}>
                        <Text style={{ fontWeight: '900', color: Colors.primary }}>MAVERIK FACILITY MANAGEMENT PVT LTD</Text>
                        {"\n\n"}Engineering-led infrastructure intelligence. Specializing in high-fidelity environmental controls, energy optimization, and mission-critical site logistics across the sub-continent.
                    </Text>
                    <View style={styles.hqActionRow}>
                        <Icon name="earth" size={16} color={Colors.textLight} />
                        <Text style={styles.hqActionText}>www.mfm.co.in</Text>
                    </View>
                </View>
            </View>

            {/* Contact Hierarchy */}
            <View style={styles.profileInfoSection}>
                <Text style={styles.profileSectionLabel}>AUTHORIZED CHANNELS</Text>
                <View style={styles.contactSheet}>
                    <TouchableOpacity style={styles.channelItem}>
                        <View style={[styles.channelIcon, { backgroundColor: '#EDF2FF' }]}><Icon name="office-building-marker" size={18} color={Colors.primary} /></View>
                        <View style={styles.channelContent}>
                            <Text style={styles.channelTitle}>Bangalore Hub</Text>
                            <Text style={styles.channelSub}>Malleshwaram, Bengaluru, KA 560003</Text>
                        </View>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.channelItem}>
                        <View style={[styles.channelIcon, { backgroundColor: '#F0FFF4' }]}><Icon name="phone-clock" size={18} color="#2F855A" /></View>
                        <View style={styles.channelContent}>
                            <Text style={styles.channelTitle}>24/7 Operations</Text>
                            <Text style={styles.channelSub}>+91-80-23466199 • Field Command</Text>
                        </View>
                    </TouchableOpacity>
                </View>
            </View>

            <TouchableOpacity
                style={styles.terminalLogout}
                onPress={() => {
                    Alert.alert("Logout", "De-authenticate current terminal?", [
                        { text: "Cancel", style: "cancel" },
                        { text: "De-authenticate", onPress: () => navigation.reset({ index: 0, routes: [{ name: 'Login' }] }), style: 'destructive' }
                    ]);
                }}
            >
                <Icon name="power-settings" size={20} color={Colors.white} />
                <Text style={styles.terminalLogoutText}>LOGOUT SESSION</Text>
            </TouchableOpacity>

            <View style={styles.footerBranding}>
                <Text style={styles.footerBrand}>MAVERIK CONNECT TERMINAL</Text>
                <Text style={styles.footerVersion}>v4.1.20 | SYSTEM-ID: 9942-X</Text>
            </View>
        </ScrollView>
    );

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor="#003B95" translucent={false} />
            <View style={styles.header}>
                <View style={styles.headerContent}>
                    {activeTab !== 'dashboard' && (
                        <TouchableOpacity
                            style={styles.headerBackBtn}
                            onPress={() => setActiveTab('dashboard')}
                        >
                            <Icon name="chevron-left" size={26} color={Colors.white} />
                        </TouchableOpacity>
                    )}
                    <View style={styles.headerLogoBadge}>
                        <Image source={require('../assets/logo.png')} style={styles.headerLogo} resizeMode="contain" />
                    </View>
                    <View style={styles.brandingStack}>
                        <Text style={styles.brandText}>MAVERIK</Text>
                        <Text style={styles.subBrandText}>FACILITY MANAGEMENT PVT LTD</Text>
                    </View>
                    <View style={styles.activeDot} />
                </View>
                <View style={styles.headerAccent} />
            </View>

            <KeyboardAvoidingView 
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={{ flex: 1 }}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 125 : 20}
            >
                <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
                    {activeTab === 'dashboard' ? renderDashboard() : activeTab === 'teams' ? renderTeams() : activeTab === 'history' ? renderHistory() : renderProfile()}
                </ScrollView>
            </KeyboardAvoidingView>

            <View style={[styles.navBar, { paddingBottom: insets.bottom || 10, height: 65 + insets.bottom }]}>
                <TouchableOpacity
                    style={[styles.navItem, activeTab === 'dashboard' && styles.navActive]}
                    onPress={() => setActiveTab('dashboard')}
                >
                    <Icon name="view-dashboard" size={24} color={activeTab === 'dashboard' ? Colors.white : Colors.textLight} />
                    {activeTab === 'dashboard' && <Text style={styles.navLabelActive}>HOME</Text>}
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.navItem, activeTab === 'teams' && styles.navActive]}
                    onPress={() => setActiveTab('teams')}
                >
                    <Icon name="account-group" size={24} color={activeTab === 'teams' ? Colors.white : Colors.textLight} />
                    {activeTab === 'teams' && <Text style={styles.navLabelActive}>TEAMS</Text>}
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.navItem, activeTab === 'history' && styles.navActive]}
                    onPress={() => setActiveTab('history')}
                >
                    <Icon name="history" size={24} color={activeTab === 'history' ? Colors.white : Colors.textLight} />
                    {activeTab === 'history' && <Text style={styles.navLabelActive}>HISTORY</Text>}
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.navItem, activeTab === 'profile' && styles.navActive]}
                    onPress={() => setActiveTab('profile')}
                >
                    <Icon name="account" size={24} color={activeTab === 'profile' ? Colors.white : Colors.textLight} />
                    {activeTab === 'profile' && <Text style={styles.navLabelActive}>PROFILE</Text>}
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8F9FB',
    },
    scrollContainer: {
        paddingBottom: 100,
        paddingHorizontal: 20,
    },
    header: {
        backgroundColor: '#002D72',
        borderTopWidth: 0,
        ...Shadows.default,
        shadowOpacity: 0.3,
        elevation: 10,
        zIndex: 100,
    },
    headerContent: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 15,
        height: 54, // Slimmer profile
    },
    headerBackBtn: {
        marginRight: 10,
        marginLeft: -5,
        padding: 5,
    },
    headerLogoBadge: {
        width: 32,
        height: 32,
        backgroundColor: '#FFFFFF',
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerLogo: {
        width: 22,
        height: 22,
    },
    brandText: {
        fontSize: 16,
        fontWeight: '900',
        color: '#FFFFFF',
        letterSpacing: 2,
    },
    subBrandText: {
        fontSize: 8,
        fontWeight: '700',
        color: 'rgba(255, 255, 255, 0.6)',
        letterSpacing: 0.5,
        marginTop: 2,
    },
    brandingStack: {
        marginLeft: 12,
        justifyContent: 'center',
    },
    activeDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#4CAF50', // Traditional green for "Online"
        marginLeft: 'auto',
        marginRight: 5,
        shadowColor: '#4CAF50',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.8,
        shadowRadius: 5,
    },
    headerAccent: {
        height: 2,
        backgroundColor: '#38BDF8',
        width: '100%',
        opacity: 0.6,
    },
    dashboardView: {
        marginTop: 20,
    },
    infoSection: {
        marginTop: 30,
    },
    infoTitle: {
        fontSize: 12,
        fontWeight: '900',
        color: Colors.textLight,
        letterSpacing: 1.5,
        marginBottom: 12,
    },
    infoCard: {
        backgroundColor: Colors.white,
        borderRadius: 20,
        padding: 15,
        ...Shadows.default,
        borderWidth: 1,
        borderColor: 'rgba(0,0,0,0.03)',
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    infoIconBox: {
        width: 36,
        height: 36,
        borderRadius: 10,
        backgroundColor: 'rgba(0, 53, 148, 0.05)',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    infoLabel: {
        fontSize: 10,
        color: Colors.textLight,
        fontWeight: '700',
    },
    infoValue: {
        fontSize: 13,
        color: Colors.primary,
        fontWeight: '800',
        marginTop: 2,
    },
    infoDivider: {
        height: 1,
        backgroundColor: 'rgba(0,0,0,0.05)',
        marginVertical: 12,
    },
    welcomeCard: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 10,
    },
    welcomeInfo: {
        marginBottom: 20,
    },
    welcomeText: {
        fontSize: 14,
        color: Colors.textLight,
        fontWeight: '600',
    },
    userName: {
        fontSize: 24,
        fontWeight: '900',
        color: Colors.primary,
        marginTop: 2,
    },
    statusBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(76, 175, 80, 0.1)',
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 20,
    },
    pulse: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: Colors.success,
        marginRight: 6,
    },
    statusLabel: {
        fontSize: 10,
        fontWeight: '800',
        color: Colors.success,
    },
    statsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 25,
        gap: 12,
    },
    statBox: {
        flex: 1,
        backgroundColor: Colors.white,
        padding: 15,
        borderRadius: 20,
        ...Shadows.default,
        borderWidth: 1,
        borderColor: 'rgba(0,0,0,0.03)',
    },
    statVal: {
        fontSize: 18,
        fontWeight: '900',
        color: Colors.primary,
    },
    statLabel: {
        fontSize: 9,
        fontWeight: '800',
        color: Colors.textLight,
        marginTop: 4,
        letterSpacing: 0.5,
    },
    quickAccessSection: {
        marginTop: 35,
    },
    sectionHeading: {
        fontSize: 12,
        fontWeight: '900',
        color: Colors.textLight,
        letterSpacing: 1.5,
        marginBottom: 15,
    },
    quickAction: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.white,
        padding: 15,
        borderRadius: 20,
        marginBottom: 12,
        ...Shadows.default,
        borderWidth: 1,
        borderColor: 'rgba(0,0,0,0.02)',
    },
    actionIconBox: {
        width: 48,
        height: 48,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
    },
    actionInfo: {
        flex: 1,
        marginLeft: 15,
    },
    actionTitle: {
        fontSize: 16,
        fontWeight: '800',
        color: Colors.primary,
    },
    actionDesc: {
        fontSize: 12,
        color: Colors.textLight,
        marginTop: 2,
    },
    teamsView: {
        marginTop: 20,
    },
    teamsHeader: {
        marginBottom: 20,
    },
    teamsTitle: {
        fontSize: 22,
        fontWeight: '900',
        color: Colors.primary,
    },
    teamsSubtitle: {
        fontSize: 14,
        color: Colors.textLight,
        marginTop: 4,
    },
    card: {
        backgroundColor: Colors.white,
        borderRadius: 20,
        marginBottom: 16,
        ...Shadows.default,
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },
    cardInner: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
    },
    iconContainer: {
        width: 60,
        height: 60,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 16,
    },
    cardMain: {
        flex: 1,
    },
    cardTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    cardTitle: {
        fontSize: 18,
        fontWeight: '900',
        color: Colors.primary,
    },
    badge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
    },
    badgeText: {
        fontSize: 9,
        fontWeight: '900',
    },
    cardDescription: {
        fontSize: 13,
        color: Colors.textLight,
        marginTop: 4,
        fontWeight: '500',
        lineHeight: 18,
    },
    arrowContainer: {
        marginLeft: 12,
        opacity: 0.8,
    },
    navBar: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: Colors.white,
        flexDirection: 'row',
        paddingHorizontal: 10,
        borderTopWidth: 1,
        borderTopColor: 'rgba(0,0,0,0.05)',
        justifyContent: 'space-between',
        alignItems: 'center',
        ...Shadows.default,
    },
    navItem: {
        alignItems: 'center',
        justifyContent: 'center',
        flex: 1,
        height: 50,
        borderRadius: 16,
        marginHorizontal: 5,
    },
    navActive: {
        backgroundColor: Colors.primary,
        flex: 1.5,
    },
    navLabelActive: {
        fontSize: 10,
        fontWeight: '900',
        color: Colors.white,
        marginTop: 2,
    },
    syncView: {
        marginTop: 20,
    },
    syncHeader: {
        marginBottom: 20,
    },
    syncTitle: {
        fontSize: 22,
        fontWeight: '900',
        color: Colors.primary,
    },
    syncSubtitle: {
        fontSize: 14,
        color: Colors.textLight,
        marginTop: 4,
    },
    syncWaitText: {
        marginTop: 40,
        textAlign: 'center',
        color: Colors.textLight,
        fontSize: 14,
        fontWeight: '600',
    },
    syncCard: {
        backgroundColor: Colors.white,
        borderRadius: 24,
        padding: 20,
        marginBottom: 16,
        ...Shadows.default,
        borderWidth: 1,
        borderColor: 'rgba(0,0,0,0.02)',
    },
    syncCardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 15,
    },
    syncProjectName: {
        fontSize: 18,
        fontWeight: '800',
        color: Colors.primary,
    },
    syncProjectMeta: {
        fontSize: 10,
        fontWeight: '800',
        color: Colors.textLight,
        marginTop: 2,
        letterSpacing: 0.5,
    },
    syncStatusBadge: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
    },
    syncStatusText: {
        fontSize: 10,
        fontWeight: '900',
    },
    syncFileList: {
        marginTop: 10,
        gap: 8,
    },
    syncFileItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F8F9FB',
        padding: 12,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: 'rgba(0,0,0,0.03)',
    },
    syncFileInfo: {
        flex: 1,
        marginLeft: 12,
    },
    syncFileName: {
        fontSize: 13,
        fontWeight: '700',
        color: Colors.text,
    },
    syncFileCat: {
        fontSize: 10,
        fontWeight: '800',
        color: Colors.primary,
        opacity: 0.6,
        marginTop: 2,
    },
    noFilesText: {
        fontSize: 12,
        color: Colors.textLight,
        fontStyle: 'italic',
        marginTop: 10,
    },
    syncDate: {
        marginTop: 15,
        fontSize: 9,
        fontWeight: '700',
        color: '#BDC3C7',
        textAlign: 'right',
    },
    emptySync: {
        marginTop: 80,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: 0.5,
    },
    emptySyncText: {
        marginTop: 20,
        fontSize: 14,
        color: Colors.textLight,
        textAlign: 'center',
        fontWeight: '600',
        paddingHorizontal: 40,
    },
    profileView: {
        paddingTop: 10,
        paddingBottom: 40,
    },
    profileHeader: {
        alignItems: 'center',
        marginBottom: 30,
        backgroundColor: Colors.white,
        padding: 30,
        borderRadius: 30,
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },
    profileAvatarBox: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: '#F8FAFC',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 15,
        borderWidth: 3,
        borderColor: Colors.primary,
        overflow: 'visible',
    },
    profileImg: {
        width: '100%',
        height: '100%',
        borderRadius: 50,
    },
    editBadge: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        backgroundColor: Colors.primary,
        width: 28,
        height: 28,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 3,
        borderColor: Colors.white,
    },
    profileName: {
        fontSize: 24,
        fontWeight: '900',
        color: Colors.primary,
        letterSpacing: 0.5,
    },
    profileRole: {
        fontSize: 9,
        fontWeight: '800',
        color: Colors.textLight,
        letterSpacing: 1.5,
        marginTop: 6,
    },
    profileInfoSection: {
        marginBottom: 30,
    },
    profileSectionLabel: {
        fontSize: 10,
        fontWeight: '900',
        color: Colors.textLight,
        letterSpacing: 1.5,
        marginBottom: 12,
        marginLeft: 10,
    },
    hqCard: {
        backgroundColor: '#F8FAFC',
        borderRadius: 20,
        padding: 20,
        borderLeftWidth: 4,
        borderLeftColor: Colors.primary,
    },
    hqText: {
        fontSize: 12,
        color: Colors.textLight,
        lineHeight: 20,
        fontWeight: '500',
    },
    hqActionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 15,
        gap: 8,
    },
    hqActionText: {
        fontSize: 11,
        fontWeight: '900',
        color: Colors.primary,
    },
    contactSheet: {
        backgroundColor: Colors.white,
        borderRadius: 24,
        padding: 5,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    channelItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 15,
    },
    channelIcon: {
        width: 42,
        height: 42,
        borderRadius: 15,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 15,
    },
    channelContent: {
        flex: 1,
    },
    channelTitle: {
        fontSize: 14,
        fontWeight: '800',
        color: Colors.primary,
    },
    channelSub: {
        fontSize: 10,
        fontWeight: '600',
        color: Colors.textLight,
        marginTop: 2,
    },
    terminalLogout: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#D32F2F',
        padding: 18,
        borderRadius: 20,
        marginTop: 10,
    },
    terminalLogoutText: {
        color: Colors.white,
        fontSize: 14,
        fontWeight: '900',
        marginLeft: 12,
        letterSpacing: 1,
    },
    footerBranding: {
        alignItems: 'center',
        marginTop: 40,
        marginBottom: 20,
    },
    footerBrand: {
        fontSize: 10,
        fontWeight: '900',
        color: Colors.textLight,
        letterSpacing: 1,
    },
    footerVersion: {
        fontSize: 8,
        fontWeight: '700',
        color: Colors.border,
        marginTop: 4,
    },
    statDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginBottom: 5,
    },
    dashboardFeed: {
        marginTop: 25,
    },
    feedHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 15,
    },
    feedTitle: {
        fontSize: 11,
        fontWeight: '900',
        color: Colors.textLight,
        letterSpacing: 1.5,
    },
    viewAllText: {
        fontSize: 11,
        fontWeight: '800',
        color: Colors.primary,
    },
    feedItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.white,
        padding: 15,
        borderRadius: 18,
        marginBottom: 12,
        ...Shadows.default,
    },
    feedIcon: {
        width: 40,
        height: 40,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 15,
    },
    feedContent: {
        flex: 1,
    },
    feedProjectName: {
        fontSize: 14,
        fontWeight: '900',
        color: Colors.primary,
    },
    feedTime: {
        fontSize: 11,
        fontWeight: '700',
        color: Colors.textLight,
    },
    emptyFeed: {
        alignItems: 'center',
        marginTop: 30,
    },
    emptyFeedText: {
        fontSize: 12,
        fontWeight: '700',
        color: Colors.border,
        marginTop: 10,
    },
    commandHeader: {
        marginBottom: 20,
        paddingHorizontal: 5,
        marginTop: 10,
    },
    commandSub: {
        fontSize: 10,
        fontWeight: '800',
        color: Colors.textLight,
        letterSpacing: 1.5,
    },
    commandUser: {
        fontSize: 28,
        fontWeight: '900',
        color: Colors.primary,
        letterSpacing: 1,
    },
    metricsBar: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.white,
        paddingVertical: 20,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        marginBottom: 30,
    },
    metricItem: {
        flex: 1,
        alignItems: 'center',
    },
    metricVal: {
        fontSize: 22,
        fontWeight: '900',
        color: Colors.primary,
    },
    metricLabel: {
        fontSize: 8,
        fontWeight: '800',
        color: Colors.textLight,
        marginTop: 4,
        letterSpacing: 0.5,
    },
    metricDivider: {
        width: 1,
        height: 30,
        backgroundColor: '#F1F5F9',
    },
    flowSection: {
        marginBottom: 35,
    },
    flowHeading: {
        fontSize: 11,
        fontWeight: '900',
        color: Colors.textLight,
        letterSpacing: 1.5,
        marginBottom: 15,
        textAlign: 'center',
    },
    workflowRoadmap: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
    },
    roadmapNode: {
        flex: 1,
        alignItems: 'center',
    },
    nodeIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 8,
    },
    nodeText: {
        fontSize: 8,
        fontWeight: '800',
        color: Colors.primary,
        textAlign: 'center',
        letterSpacing: 0.5,
    },
    roadmapLine: {
        width: 30,
        height: 2,
        backgroundColor: '#E2E8F0',
        marginBottom: 20,
    },
    missionCard: {
        backgroundColor: Colors.white,
        borderRadius: 24,
        padding: 20,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    missionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 15,
    },
    missionIconBox: {
        width: 48,
        height: 48,
        borderRadius: 14,
        backgroundColor: '#F0F4F8',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 15,
    },
    missionHeaderText: {
        flex: 1,
    },
    missionTitle: {
        fontSize: 16,
        fontWeight: '900',
        color: Colors.primary,
        letterSpacing: 0.5,
    },
    missionSub: {
        fontSize: 10,
        fontWeight: '700',
        color: Colors.textLight,
        letterSpacing: 1,
    },
    missionText: {
        fontSize: 13,
        color: Colors.text,
        lineHeight: 20,
        fontWeight: '500',
        marginBottom: 20,
    },
    missionGrid: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        backgroundColor: '#F8FAFC',
        borderRadius: 18,
        padding: 15,
    },
    missionGridItem: {
        flex: 1,
        alignItems: 'center',
    },
    missionGridLabel: {
        fontSize: 8,
        fontWeight: '800',
        color: Colors.textLight,
        marginTop: 5,
        letterSpacing: 0.5,
    },
    missionGridVal: {
        fontSize: 10,
        fontWeight: '900',
        color: Colors.primary,
        marginTop: 2,
    },
    // Missing History Styles
    syncFilterBar: {
        marginBottom: 20,
    },
    syncSearchRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginBottom: 15,
    },
    syncSearchBar: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.white,
        paddingHorizontal: 15,
        height: 50,
        borderRadius: 15,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        ...Shadows.default,
    },
    syncSearchInput: {
        flex: 1,
        marginLeft: 10,
        fontSize: 14,
        color: Colors.text,
        fontWeight: '400',
    },
    advFilterBtn: {
        width: 50,
        height: 50,
        borderRadius: 15,
        backgroundColor: Colors.white,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        ...Shadows.default,
    },
    advFilterBtnActive: {
        backgroundColor: Colors.primary,
        borderColor: Colors.primary,
    },
    syncFilterScroll: {
        marginBottom: 10,
    },
    syncFilterChip: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 12,
        backgroundColor: Colors.white,
        marginRight: 8,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    syncFilterChipActive: {
        backgroundColor: Colors.primary,
        borderColor: Colors.primary,
    },
    syncFilterChipText: {
        fontSize: 12,
        fontWeight: '700',
        color: Colors.textLight,
    },
    syncFilterChipActiveText: {
        color: Colors.white,
    },
    loadingHistory: {
        marginTop: 100,
        alignItems: 'center',
    },
    historyCard: {
        backgroundColor: Colors.white,
        borderRadius: 24,
        padding: 20,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: '#F1F5F9',
        ...Shadows.default,
        shadowOpacity: 0.08,
    },
    historyCardMain: {
        flexDirection: 'row',
    },
    historyIconBox: {
        width: 54,
        height: 54,
        borderRadius: 18,
        backgroundColor: '#F1F5F9',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 15,
    },
    historyContent: {
        flex: 1,
    },
    historyHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    historyProjectName: {
        fontSize: 18,
        fontWeight: '900',
        color: Colors.primary,
        flex: 1,
        marginRight: 10,
    },
    historyStatusBadge: {
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 8,
    },
    historyStatusText: {
        fontSize: 10,
        fontWeight: '900',
        letterSpacing: 0.5,
    },
    historyCompanyText: {
        fontSize: 12,
        fontWeight: '700',
        color: Colors.textLight,
        marginTop: 4,
    },
    historyTagRow: {
        flexDirection: 'row',
        marginTop: 12,
        gap: 10,
    },
    historyTag: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F8FAFC',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
    },
    historyTagText: {
        fontSize: 11,
        fontWeight: '600',
        color: Colors.textLight,
        marginLeft: 4,
    },
    historyFileSection: {
        marginTop: 15,
    },
    fileDivider: {
        height: 1,
        backgroundColor: '#F1F5F9',
        marginBottom: 15,
    },
    fileHeader: {
        marginBottom: 10,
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
    historyFileChip: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F0F7FF',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#E1EFFF',
    },
    historyFileName: {
        fontSize: 12,
        fontWeight: '700',
        color: Colors.primary,
        marginHorizontal: 8,
        maxWidth: 120,
    },
    categoryDot: {
        width: 4,
        height: 4,
        borderRadius: 2,
        backgroundColor: 'rgba(0, 53, 148, 0.3)',
        marginRight: 6,
    },
    historyFileCat: {
        fontSize: 9,
        fontWeight: '800',
        color: Colors.textLight,
        textTransform: 'uppercase',
    },
    historyFooter: {
        marginTop: 15,
        paddingTop: 15,
        borderTopWidth: 1,
        borderTopColor: '#F8FAFC',
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    attachmentBrief: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    attachmentBriefText: {
        fontSize: 10,
        fontWeight: '800',
        color: Colors.textLight,
        letterSpacing: 0.5,
    },
    viewDetailBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    viewDetailText: {
        fontSize: 11,
        fontWeight: '900',
        color: Colors.primary,
        letterSpacing: 0.2,
    },
    historyDateText: {
        fontSize: 10,
        fontWeight: '700',
        color: Colors.hold,
        letterSpacing: 0.2,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 29, 74, 0.6)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: Colors.white,
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
        height: '80%',
        paddingBottom: 30,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 24,
        borderBottomWidth: 1,
        borderBottomColor: '#F1F5F9',
    },
    modalTitle: {
        fontSize: 22,
        fontWeight: '900',
        color: Colors.primary,
    },
    modalScroll: {
        padding: 24,
    },
    filterGroupLabel: {
        fontSize: 11,
        fontWeight: '900',
        color: Colors.textLight,
        letterSpacing: 1.5,
        marginBottom: 15,
        marginTop: 10,
    },
    modalInput: {
        backgroundColor: '#F8FAFC',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: 14,
        padding: 15,
        fontSize: 15,
        color: Colors.text,
        fontWeight: '400',
        marginBottom: 12,
    },
    dateFilterRow: {
        flexDirection: 'row',
        marginBottom: 12,
    },
    modalFooter: {
        flexDirection: 'row',
        padding: 24,
        borderTopWidth: 1,
        borderTopColor: '#F1F5F9',
        gap: 12,
    },
    resetBtn: {
        flex: 1,
        height: 56,
        borderRadius: 16,
        borderWidth: 2,
        borderColor: '#E2E8F0',
        alignItems: 'center',
        justifyContent: 'center',
    },
    resetBtnText: {
        fontSize: 14,
        fontWeight: '900',
        color: Colors.textLight,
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
    applyBtnText: {
        fontSize: 14,
        fontWeight: '900',
        color: Colors.white,
        letterSpacing: 1,
    },
});

export default DashboardSelectionScreen;

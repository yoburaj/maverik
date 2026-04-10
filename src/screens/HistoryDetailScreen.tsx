import { useNavigation, useRoute } from '@react-navigation/native';
import React from 'react';
import { 
    Dimensions, 
    ScrollView, 
    StatusBar, 
    StyleSheet, 
    Text, 
    TouchableOpacity, 
    View, 
    Alert,
    Platform
} from 'react-native';
import * as Sharing from 'expo-sharing';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { Colors, Shadows } from '../styles/theme';

const { width } = Dimensions.get('window');

const HistoryDetailScreen = () => {
    const navigation = useNavigation();
    const route = useRoute<any>();
    const insets = useSafeAreaInsets();
    const project = route.params?.project;

    if (!project) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                        <Icon name="arrow-left" size={24} color={Colors.white} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Details Not Found</Text>
                </View>
                <View style={styles.center}>
                    <Icon name="alert-circle-outline" size={60} color={Colors.border} />
                    <Text style={styles.emptyText}>Record data unavailable.</Text>
                </View>
            </SafeAreaView>
        );
    }

    const handleViewFile = async (fileUri: string, fileName: string) => {
        try {
            const isAvailable = await Sharing.isAvailableAsync();
            if (!isAvailable) {
                Alert.alert("System Error", "Sharing is not available on this device.");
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

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor="#002D72" />
            
            <View style={styles.header}>
                <View style={styles.headerTop}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                        <Icon name="arrow-left" size={24} color={Colors.white} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Log Record Summary</Text>
                    <View style={{ width: 40 }} />
                </View>
                
                <View style={styles.projectIdentity}>
                    <View style={[styles.typeBadge, {
                        backgroundColor: project.type === 'Service' ? '#E8F5E9' : project.type === 'Office' ? '#E3F2FD' : '#FFF3E0'
                    }]}>
                        <Icon
                            name={project.type === 'Service' ? 'wrench' : project.type === 'Office' ? 'office-building' : 'briefcase-check'}
                            size={14}
                            color={project.type === 'Service' ? '#2E7D32' : project.type === 'Office' ? '#1976D2' : '#E65100'}
                            style={{ marginRight: 6 }}
                        />
                        <Text style={[styles.typeText, {
                            color: project.type === 'Service' ? '#2E7D32' : project.type === 'Office' ? '#1976D2' : '#E65100'
                        }]}>{project.type.toUpperCase()}</Text>
                    </View>
                    <Text style={styles.projectNameMain}>{project.name}</Text>
                    <View style={styles.syncStatusRow}>
                        <Icon name="check-decagram" size={16} color="#4CAF50" />
                        <Text style={styles.syncStatusText}>ARCHIVE SYNCED ON {new Date(project.createdAt).toLocaleDateString()}</Text>
                    </View>
                </View>
            </View>

            <ScrollView 
                style={styles.content} 
                contentContainerStyle={[styles.scrollContent, { paddingBottom: 40 }]}
                showsVerticalScrollIndicator={false}
            >
                {/* Core Dimensions */}
                <View style={styles.card}>
                    <View style={styles.fieldSection}>
                        <View style={styles.fieldItem}>
                            <Text style={styles.fieldLabel}>INCHARGE NAME</Text>
                            <View style={styles.fieldValueContainer}>
                                <Icon name="account-tie-outline" size={20} color={Colors.primary} />
                                <Text style={styles.fieldValueText}>{project.incharge}</Text>
                            </View>
                        </View>
                    </View>

                    <View style={styles.fieldSection}>
                        <View style={styles.fieldItem}>
                            <Text style={styles.fieldLabel}>SITE NAME</Text>
                            <View style={styles.fieldValueContainer}>
                                <Icon name="domain" size={20} color={Colors.primary} />
                                <Text style={styles.fieldValueText}>{project.company || 'Maverik Internal'}</Text>
                            </View>
                        </View>
                    </View>

                    <View style={styles.fieldSection}>
                        <View style={styles.fieldItem}>
                            <Text style={styles.fieldLabel}>LOCATION</Text>
                            <View style={styles.fieldValueContainer}>
                                <Icon name="map-marker-radius" size={20} color={Colors.primary} />
                                <Text style={styles.fieldValueText}>{project.location || 'N/A'}</Text>
                            </View>
                        </View>
                    </View>

                    <View style={[styles.fieldSection, { borderBottomWidth: 0, paddingBottom: 0 }]}>
                        <View style={styles.fieldItem}>
                            <Text style={styles.fieldLabel}>WORK PROGRESS</Text>
                            <View style={[styles.statusTag, {
                                backgroundColor: project.status === 'Completed' ? '#F0FFF4' : project.status === 'Hold' ? '#FFF5F0' : '#F0F4FF'
                            }]}>
                                <View style={[styles.statusDot, {
                                    backgroundColor: project.status === 'Completed' ? '#38A169' : project.status === 'Hold' ? '#DD6B20' : Colors.primary
                                }]} />
                                <Text style={[styles.statusLabel, {
                                    color: project.status === 'Completed' ? '#2F855A' : project.status === 'Hold' ? '#C05621' : Colors.primary
                                }]}>{project.status}</Text>
                            </View>
                        </View>
                    </View>
                </View>

                {/* Workers Section */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <Icon name="account-group-outline" size={20} color={Colors.primary} />
                        <Text style={styles.cardTitle}>WORKERS NAME LIST</Text>
                        <View style={styles.countBadge}>
                            <Text style={styles.countText}>{project.employees?.length || 0}</Text>
                        </View>
                    </View>
                    <View style={styles.workersList}>
                        {project.employees && project.employees.length > 0 ? (
                            project.employees.map((emp: any, index: number) => (
                                <View key={emp.id} style={styles.workerItem}>
                                    <Text style={styles.bullet}>•</Text>
                                    <Text style={styles.workerName}>{emp.name}</Text>
                                </View>
                            ))
                        ) : (
                            <Text style={styles.emptyWorkers}>No personnel rostered for this mission.</Text>
                        )}
                    </View>
                </View>

                {/* Attachment Section */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <Icon name="paperclip" size={20} color={Colors.primary} />
                        <Text style={styles.cardTitle}>ATTACHMENTS</Text>
                    </View>
                    <View style={styles.attachmentsList}>
                        {project.files && project.files.length > 0 ? (
                            project.files.map((file: any) => (
                                <View key={file.id} style={styles.fileRow}>
                                    <View style={styles.fileInfo}>
                                        <Icon name="file-document-outline" size={24} color={Colors.primary} />
                                        <View style={{ marginLeft: 12, flex: 1 }}>
                                            <Text style={styles.fileName} numberOfLines={1}>{file.name}</Text>
                                            <Text style={styles.fileCat}>{file.category}</Text>
                                        </View>
                                    </View>
                                    <TouchableOpacity 
                                        style={styles.viewFileBtn} 
                                        onPress={() => handleViewFile(file.path, file.name)}
                                    >
                                        <Text style={styles.viewFileText}>VIEW FILE</Text>
                                        <Icon name="open-in-new" size={14} color={Colors.primary} />
                                    </TouchableOpacity>
                                </View>
                            ))
                        ) : (
                            <Text style={styles.emptyWorkers}>No digital assets attached.</Text>
                        )}
                    </View>
                </View>

                {/* Remarks Section */}
                <View style={[styles.card, { backgroundColor: '#F0F4F8', borderStyle: 'dashed' }]}>
                    <View style={styles.cardHeader}>
                        <Icon name="comment-text-outline" size={20} color={Colors.primary} />
                        <Text style={styles.cardTitle}>FIELD REMARKS</Text>
                    </View>
                    <View style={styles.remarksBox}>
                        <Text style={styles.remarksText}>
                            {project.remarks || 'No detailed observations recorded for this archival period.'}
                        </Text>
                    </View>
                </View>
                
                <View style={styles.idStamp}>
                    <Text style={styles.stampText}>SECURITY AUDIT ID: LOG-{project.id.toString().padStart(6, '0')}</Text>
                    <Text style={styles.stampText}>LAST UPDATED: {new Date(project.createdAt).toLocaleTimeString()} IST</Text>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8F9FB',
    },
    header: {
        backgroundColor: '#002D72',
        paddingHorizontal: 20,
        paddingTop: 10,
        paddingBottom: 30,
        borderBottomLeftRadius: 36,
        borderBottomRightRadius: 36,
        ...Shadows.default,
        shadowColor: '#000',
        shadowOpacity: 0.2,
    },
    headerTop: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 25,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '900',
        color: Colors.white,
        letterSpacing: 0.5,
    },
    backBtn: {
        width: 40,
        height: 40,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(255,255,255,0.1)',
    },
    projectIdentity: {
        alignItems: 'center',
    },
    typeBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 10,
        marginBottom: 12,
    },
    typeText: {
        fontSize: 11,
        fontWeight: '900',
        letterSpacing: 0.5,
    },
    projectNameMain: {
        fontSize: 24,
        fontWeight: '900',
        color: Colors.white,
        textAlign: 'center',
        marginBottom: 8,
    },
    syncStatusRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    syncStatusText: {
        fontSize: 10,
        fontWeight: '800',
        color: '#A5D6A7',
        letterSpacing: 0.5,
    },
    content: {
        flex: 1,
    },
    scrollContent: {
        padding: 20,
        paddingTop: 25,
    },
    card: {
        backgroundColor: Colors.white,
        borderRadius: 24,
        padding: 22,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: '#F1F5F9',
        ...Shadows.default,
        shadowOpacity: 0.05,
    },
    fieldSection: {
        borderBottomWidth: 1,
        borderBottomColor: '#F1F5F9',
        paddingBottom: 15,
        marginBottom: 15,
    },
    fieldItem: {
        gap: 8,
    },
    fieldLabel: {
        fontSize: 10,
        fontWeight: '900',
        color: Colors.textLight,
        letterSpacing: 1.2,
    },
    fieldValueContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    fieldValueText: {
        fontSize: 16,
        fontWeight: '700',
        color: Colors.primary,
        flex: 1,
    },
    statusTag: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 10,
    },
    statusDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginRight: 8,
    },
    statusLabel: {
        fontSize: 12,
        fontWeight: '900',
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 20,
        gap: 12,
    },
    cardTitle: {
        fontSize: 13,
        fontWeight: '900',
        color: Colors.primary,
        letterSpacing: 0.8,
        flex: 1,
    },
    countBadge: {
        backgroundColor: Colors.primary,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
    },
    countText: {
        color: Colors.white,
        fontSize: 10,
        fontWeight: '900',
    },
    workersList: {
        gap: 14,
    },
    workerItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    bullet: {
        fontSize: 20,
        color: Colors.primary,
        fontWeight: '900',
    },
    workerName: {
        fontSize: 15,
        fontWeight: '600',
        color: Colors.text,
    },
    emptyWorkers: {
        fontSize: 13,
        color: Colors.hold,
        fontStyle: 'italic',
        textAlign: 'center',
        paddingVertical: 10,
    },
    attachmentsList: {
        gap: 15,
    },
    fileRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#F8FAFC',
        padding: 12,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#EDF2F7',
    },
    fileInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    fileName: {
        fontSize: 14,
        fontWeight: '700',
        color: Colors.primary,
    },
    fileCat: {
        fontSize: 10,
        fontWeight: '800',
        color: Colors.textLight,
        textTransform: 'uppercase',
    },
    viewFileBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 12,
        paddingVertical: 8,
        backgroundColor: Colors.white,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    viewFileText: {
        fontSize: 11,
        fontWeight: '900',
        color: Colors.primary,
    },
    remarksBox: {
        backgroundColor: Colors.white,
        padding: 15,
        borderRadius: 15,
    },
    remarksText: {
        fontSize: 14,
        color: Colors.text,
        lineHeight: 22,
        fontWeight: '500',
    },
    center: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 40,
    },
    emptyText: {
        fontSize: 14,
        color: Colors.textLight,
        marginTop: 15,
        fontWeight: '600',
    },
    idStamp: {
        marginTop: 10,
        alignItems: 'center',
        opacity: 0.5,
    },
    stampText: {
        fontSize: 9,
        fontWeight: '800',
        color: Colors.textLight,
        letterSpacing: 0.5,
        marginBottom: 4,
    }
});

export default HistoryDetailScreen;

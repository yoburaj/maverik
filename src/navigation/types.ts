export type RootStackParamList = {
    Login: undefined;
    DashboardSelection: { username?: string };
    Dashboard: { type: 'Office' | 'Service' | 'Project' };
    History: undefined;
    HistoryDetail: { project: any };
};

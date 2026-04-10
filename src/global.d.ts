declare module 'react-native-vector-icons/MaterialCommunityIcons';
declare module 'react-native-sqlite-storage' {
    export interface SQLiteDatabase {
        executeSql(sql: string, params?: any[]): Promise<any>;
        transaction(callback: (tx: any) => void): Promise<any>;
    }
    export function openDatabase(params: any): Promise<SQLiteDatabase>;
    export function enablePromise(enable: boolean): void;
}
declare module 'react-native-document-picker';
declare module 'react-native-fs';

import * as SQLite from 'expo-sqlite';

const database_name = "maverik_v4.db"; // Versioned for clean state transition

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;
let initialized = false;

export const getDBConnection = async (): Promise<SQLite.SQLiteDatabase> => {
    if (dbPromise && initialized) return dbPromise;
    
    if (!dbPromise) {
        dbPromise = (async () => {
            try {
                const db = await SQLite.openDatabaseAsync(database_name);
                // Atomic initialization
                await createTables(db);
                initialized = true;
                return db;
            } catch (error) {
                dbPromise = null;
                initialized = false;
                console.error("Atomic DB Startup Failure:", error);
                throw error;
            }
        })();
    }
    
    return dbPromise;
};

export const createTables = async (db: SQLite.SQLiteDatabase) => {
    try {
        // Use a transaction for schema safety
        await db.withTransactionAsync(async () => {
            await db.execAsync(`
                PRAGMA foreign_keys = ON;
                CREATE TABLE IF NOT EXISTS projects (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    type TEXT NOT NULL,
                    incharge TEXT DEFAULT '',
                    company TEXT DEFAULT '',
                    location TEXT DEFAULT '',
                    status TEXT DEFAULT 'Ongoing',
                    remarks TEXT DEFAULT '',
                    createdAt DATETIME DEFAULT (datetime('now', 'localtime'))
                );
                CREATE TABLE IF NOT EXISTS employees (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    project_id INTEGER,
                    name TEXT NOT NULL,
                    FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE CASCADE
                );
                CREATE TABLE IF NOT EXISTS files (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    project_id INTEGER,
                    name TEXT NOT NULL,
                    path TEXT NOT NULL,
                    category TEXT NOT NULL,
                    createdAt DATETIME DEFAULT (datetime('now', 'localtime')),
                    FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE CASCADE
                );
            `);
        });
        console.log("DB Schema Verified: Authorized");
    } catch (error) {
        console.error("Table Schema Error:", error);
        throw error; // Rethrow to prevent partial initialization
    }
};

export const saveProject = async (db: SQLite.SQLiteDatabase, project: any, employees: string[], files: any[]) => {
    try {
        let projectId: number = 0;
        await db.withTransactionAsync(async () => {
            // Force literal strings for all JSI parameters
            const params = [
                String(project.name || 'Untitled'),
                String(project.type || 'Service'),
                String(project.incharge || ''),
                String(project.company || ''),
                String(project.location || ''),
                String(project.status || 'Ongoing'),
                String(project.remarks || '')
            ];

            const result = await db.runAsync(
                "INSERT INTO projects (name, type, incharge, company, location, status, remarks) VALUES (?, ?, ?, ?, ?, ?, ?)",
                params
            );
            
            projectId = result.lastInsertRowId;
            if (!projectId) throw new Error("ID Generation Failure");

            for (const empName of employees) {
                if (empName && String(empName).trim()) {
                    await db.runAsync("INSERT INTO employees (project_id, name) VALUES (?, ?)", [projectId, String(empName).trim()]);
                }
            }

            for (const file of files) {
                if (file && file.path) {
                    await db.runAsync("INSERT INTO files (project_id, name, path, category) VALUES (?, ?, ?, ?)", [
                        projectId, 
                        String(file.name || 'document'), 
                        String(file.path), 
                        String(file.category || 'Attachment')
                    ]);
                }
            }
        });
        return projectId;
    } catch (error) {
        console.error("Save Transaction Crash:", error);
        throw error;
    }
};

export const getProjects = async (db: SQLite.SQLiteDatabase, filters?: any) => {
    try {
        // Guard against invalid DB state
        if (!db) {
            console.error("DB Handle Invalid at getProjects");
            return [];
        }

        let query = "SELECT id, name, type, incharge, company, location, status, remarks, createdAt FROM projects";
        let params: any[] = [];
        let conditions: string[] = [];

        if (filters) {
            if (filters.name && String(filters.name).trim() !== "") {
                conditions.push("name LIKE ?");
                params.push(`%${String(filters.name)}%`);
            }
            if (filters.incharge && String(filters.incharge).trim() !== "") {
                conditions.push("incharge LIKE ?");
                params.push(`%${String(filters.incharge)}%`);
            }
            if (filters.company && String(filters.company).trim() !== "") {
                conditions.push("company LIKE ?");
                params.push(`%${String(filters.company)}%`);
            }
            if (filters.type && filters.type !== "All" && filters.type !== "Any") {
                conditions.push("type = ?");
                params.push(String(filters.type));
            }
            if (filters.location && String(filters.location).trim() !== "") {
                conditions.push("location LIKE ?");
                params.push(`%${String(filters.location)}%`);
            }
            if (filters.month && String(filters.month).trim() !== "") {
                const paddedMonth = String(filters.month).trim().padStart(2, '0');
                conditions.push("strftime('%m', createdAt) = ?");
                params.push(paddedMonth);
            }
            if (filters.year && String(filters.year).trim() !== "") {
                conditions.push("strftime('%Y', createdAt) = ?");
                params.push(String(filters.year).trim());
            }
            if (filters.day && String(filters.day).trim() !== "") {
                const paddedDay = String(filters.day).trim().padStart(2, '0');
                conditions.push("strftime('%d', createdAt) = ?");
                params.push(paddedDay);
            }
            
            if (filters.timeRange) {
                switch(filters.timeRange) {
                    case 'today':
                        conditions.push("date(createdAt) = date('now', 'localtime')");
                        break;
                    case 'lastWeek':
                        conditions.push("date(createdAt) >= date('now', '-7 days', 'localtime') AND date(createdAt) < date('now', 'localtime')");
                        break;
                    case 'lastMonth':
                        conditions.push("date(createdAt) >= date('now', '-30 days', 'localtime') AND date(createdAt) < date('now', 'localtime')");
                        break;
                    case 'lastYear':
                        conditions.push("date(createdAt) >= date('now', '-1 year', 'localtime') AND date(createdAt) < date('now', 'localtime')");
                        break;
                    case 'custom':
                        if (filters.startDate) {
                            conditions.push("date(createdAt) >= date(?)");
                            params.push(String(filters.startDate));
                        }
                        if (filters.endDate) {
                            conditions.push("date(createdAt) <= date(?)");
                            params.push(String(filters.endDate));
                        }
                        break;
                }
            }
        }

        if (conditions.length > 0) {
            query += " WHERE " + conditions.join(" AND ");
        }

        query += " ORDER BY createdAt DESC";

        // VITAL: Ensure all params are strictly mapped to avoid JSI null pointers
        const sanitizedParams = params.map(p => p === undefined ? null : p);

        if (sanitizedParams.length === 0) {
            return await db.getAllAsync(query);
        } else {
            return await db.getAllAsync(query, sanitizedParams);
        }
    } catch (error) {
        console.error("getProjects Engine Fault:", error);
        return [];
    }
};

export const getProjectFiles = async (db: SQLite.SQLiteDatabase, projectId: number) => {
    try {
        if (!projectId) return [];
        return await db.getAllAsync("SELECT id, name, path, category, createdAt FROM files WHERE project_id = ?", [Number(projectId)]);
    } catch (error) {
        console.error("getFileStack Crash:", error);
        return [];
    }
};

export const getProjectEmployees = async (db: SQLite.SQLiteDatabase, projectId: number) => {
    try {
        if (!projectId) return [];
        return await db.getAllAsync("SELECT id, name FROM employees WHERE project_id = ?", [Number(projectId)]);
    } catch (error) {
        console.error("getEmployeeStack Crash:", error);
        return [];
    }
};

export const getDashboardStats = async (db: SQLite.SQLiteDatabase) => {
    try {
        const results = await db.getAllAsync<{total: number, finished: number, ongoing: number}>(`
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) as finished,
                SUM(CASE WHEN status = 'In Progress' OR status = 'Ongoing' THEN 1 ELSE 0 END) as ongoing
            FROM projects
        `);
        return results[0] || { total: 0, finished: 0, ongoing: 0 };
    } catch (error) {
        console.error("Stats Processor Error:", error);
        return { total: 0, finished: 0, ongoing: 0 };
    }
};

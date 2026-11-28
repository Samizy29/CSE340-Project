import db from './db.js';

const addVolunteer = async (userId, projectId) => {
    await db.query(`
        INSERT INTO project_volunteer (user_id, project_id)
        VALUES ($1, $2)
        ON CONFLICT (user_id, project_id) DO NOTHING;
    `, [userId, projectId]);
};

const removeVolunteer = async (userId, projectId) => {
    await db.query(`
        DELETE FROM project_volunteer
        WHERE user_id = $1 AND project_id = $2;
    `, [userId, projectId]);
};

const getVolunteeredProjects = async (userId) => {
    const result = await db.query(`
        SELECT p.project_id, p.title, p.description, p.date, p.location,
               o.name AS organization_name, pv.signed_up_at
        FROM project_volunteer pv
        JOIN project p ON p.project_id = pv.project_id
        JOIN organization o ON o.organization_id = p.organization_id
        WHERE pv.user_id = $1
        ORDER BY p.date, p.title;
    `, [userId]);
    return result.rows;
};

const isUserVolunteering = async (userId, projectId) => {
    const result = await db.query(`
        SELECT 1
        FROM project_volunteer
        WHERE user_id = $1 AND project_id = $2;
    `, [userId, projectId]);
    return result.rowCount > 0;
};

export { addVolunteer, removeVolunteer, getVolunteeredProjects, isUserVolunteering };

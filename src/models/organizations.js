import db from './db.js';

const getAllOrganizations = async () => {
    const query = `
        SELECT organization_id, name, description, contact_email, logo_filename
        FROM organization
        ORDER BY name;
    `;
    const result = await db.query(query);
    return result.rows;
};

const getOrganizationDetails = async (organizationId) => {
    const query = `
        SELECT organization_id, name, description, contact_email, logo_filename
        FROM organization
        WHERE organization_id = $1;
    `;

    const queryParams = [organizationId];
    const result = await db.query(query, queryParams);

    // Return the first row, or null if no organization was found
    return result.rows.length > 0 ? result.rows[0] : null;
};

const createOrganization = async (name, description, contactEmail, logoFilename) => {
    const result = await db.query(`
        INSERT INTO organization (name, description, contact_email, logo_filename)
        VALUES ($1, $2, $3, $4) RETURNING organization_id;
    `, [name, description, contactEmail, logoFilename]);
    return result.rows[0].organization_id;
};

const updateOrganization = async (id, name, description, contactEmail) => {
    const result = await db.query(`
        UPDATE organization SET name = $1, description = $2, contact_email = $3
        WHERE organization_id = $4 RETURNING organization_id;
    `, [name, description, contactEmail, id]);
    if (!result.rows.length) throw new Error('Failed to update organization');
    return result.rows[0].organization_id;
};

export { getAllOrganizations, getOrganizationDetails, createOrganization, updateOrganization };

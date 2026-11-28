import { randomUUID } from 'node:crypto';
import bcrypt from 'bcrypt';
import pg from 'pg';

const base = 'https://cse340-project-u0qx.onrender.com';
const pool = new pg.Pool({ connectionString: process.env.DB_URL, ssl: { rejectUnauthorized: false } });
const email = `week6-live-check-${randomUUID()}@example.invalid`;
const password = randomUUID();
let userId;

try {
    const hash = await bcrypt.hash(password, 10);
    const inserted = await pool.query(`
        INSERT INTO users (name, email, password_hash, role_id)
        VALUES ('Week 06 Live Check', $1, $2, (SELECT role_id FROM roles WHERE role_name = 'user'))
        RETURNING user_id;
    `, [email, hash]);
    userId = inserted.rows[0].user_id;

    const login = await fetch(`${base}/login`, {
        method: 'POST', redirect: 'manual',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ email, password })
    });
    if (login.status !== 302) throw new Error(`Hosted login returned ${login.status}`);
    const cookie = login.headers.getSetCookie().map(value => value.split(';')[0]).join('; ');

    const signup = await fetch(`${base}/project/1/volunteer`, { method: 'POST', redirect: 'manual', headers: { cookie } });
    if (signup.status !== 302) throw new Error(`Hosted signup route returned ${signup.status}`);
    const [detail, dashboard] = await Promise.all([
        fetch(`${base}/project/1`, { headers: { cookie } }).then(response => response.text()),
        fetch(`${base}/dashboard`, { headers: { cookie } }).then(response => response.text())
    ]);
    if (!detail.includes('You are volunteering for this project') || !dashboard.includes('Community Garden Shed Build')) {
        throw new Error('Hosted signup did not appear on project details and dashboard');
    }

    const removal = await fetch(`${base}/project/1/unvolunteer`, {
        method: 'POST', redirect: 'manual', headers: { cookie, 'content-type': 'application/x-www-form-urlencoded' },
        body: 'returnToDashboard=true'
    });
    if (removal.status !== 302 || removal.headers.get('location') !== '/dashboard') throw new Error('Hosted removal route failed');
    const afterRemoval = await (await fetch(`${base}/dashboard`, { headers: { cookie } })).text();
    if (afterRemoval.includes('Community Garden Shed Build')) throw new Error('Project remained after hosted removal');

    process.stdout.write('Hosted signup, dashboard display, and removal flow passed.\n');
} finally {
    if (userId) await pool.query('DELETE FROM users WHERE user_id = $1', [userId]);
    await pool.end();
}

import bcrypt from 'bcrypt';
import { body, validationResult } from 'express-validator';
import { authenticateUser, createUser, getAllUsers } from '../models/users.js';
import { getVolunteeredProjects } from '../models/volunteers.js';

const registrationValidation = [
    body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 150 }).withMessage('Name must be 150 characters or fewer'),
    body('email').trim().isEmail().withMessage('Enter a valid email address').normalizeEmail().isLength({ max: 255 }).withMessage('Email must be 255 characters or fewer'),
    body('password').isLength({ min: 7, max: 72 }).withMessage('Password must be between 7 and 72 characters')
];

const showUserRegistrationForm = (req, res) => res.render('register', { title: 'Register' });

const processUserRegistrationForm = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        errors.array().forEach(error => req.flash('error', error.msg));
        return res.redirect('/register');
    }
    try {
        const passwordHash = await bcrypt.hash(req.body.password, 10);
        await createUser(req.body.name, req.body.email, passwordHash);
        req.flash('success', 'Registration successful. Please log in.');
        return res.redirect('/login');
    } catch (error) {
        if (error.code === '23505') {
            req.flash('error', 'An account with that email already exists.');
            return res.redirect('/register');
        }
        console.error('Error registering user:', error);
        req.flash('error', 'Registration could not be completed. Please try again.');
        return res.redirect('/register');
    }
};

const showLoginForm = (req, res) => res.render('login', { title: 'Login' });

const processLoginForm = async (req, res) => {
    try {
        const user = await authenticateUser(req.body.email || '', req.body.password || '');
        if (!user) {
            req.flash('error', 'Invalid email or password.');
            return res.redirect('/login');
        }
        // Regenerate the session after authentication to prevent session fixation.
        req.session.regenerate(error => {
            if (error) return res.status(500).send('Unable to start a session.');
            req.session.user = user;
            req.session.save(saveError => {
                if (saveError) return res.status(500).send('Unable to save the session.');
                req.flash('success', 'Login successful.');
                if (res.locals.NODE_ENV === 'development') console.log('User logged in:', user.email);
                res.redirect('/dashboard');
            });
        });
    } catch (error) {
        console.error('Error during login:', error);
        req.flash('error', 'An error occurred during login. Please try again.');
        res.redirect('/login');
    }
};

const processLogout = (req, res, next) => {
    if (!req.session) return res.redirect('/login?loggedOut=1');
    req.session.destroy(error => {
        if (error) return next(error);
        res.clearCookie('connect.sid');
        res.redirect('/login?loggedOut=1');
    });
};

const requireLogin = (req, res, next) => {
    if (!req.session?.user) {
        req.flash('error', 'You must be logged in to access that page.');
        return res.redirect('/login');
    }
    next();
};

const requireRole = role => (req, res, next) => {
    if (!req.session?.user) {
        req.flash('error', 'You must be logged in to access that page.');
        return res.redirect('/login');
    }
    if (req.session.user.role_name !== role) {
        req.flash('error', 'You do not have permission to access that page.');
        return res.redirect('/');
    }
    next();
};

const showDashboard = async (req, res, next) => {
    try {
        const volunteeredProjects = await getVolunteeredProjects(req.session.user.user_id);
        return res.render('dashboard', {
            title: 'Dashboard',
            name: req.session.user.name,
            email: req.session.user.email,
            volunteeredProjects
        });
    } catch (error) {
        return next(error);
    }
};

const showUsersPage = async (req, res) => res.render('users', {
    title: 'Registered Users',
    users: await getAllUsers()
});

export {
    registrationValidation,
    showUserRegistrationForm,
    processUserRegistrationForm,
    showLoginForm,
    processLoginForm,
    processLogout,
    requireLogin,
    requireRole,
    showDashboard,
    showUsersPage
};

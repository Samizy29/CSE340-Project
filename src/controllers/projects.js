// Import any needed model functions
import { getUpcomingProjects, getProjectDetails } from '../models/projects.js';
import { getCategoriesByProjectId } from '../models/categories.js';
import { body, validationResult } from 'express-validator';
import { getAllOrganizations } from '../models/organizations.js';
import { createProject, updateProject } from '../models/projects.js';
import { addVolunteer, removeVolunteer, isUserVolunteering } from '../models/volunteers.js';

// Define any constants
const NUMBER_OF_UPCOMING_PROJECTS = 5;
const projectValidation = [
    body('title').trim().notEmpty().withMessage('Title is required').bail().isLength({ min: 3, max: 200 }).withMessage('Title must be between 3 and 200 characters'),
    body('description').trim().notEmpty().withMessage('Description is required').bail().isLength({ max: 999 }).withMessage('Description must be fewer than 1000 characters'),
    body('location').trim().notEmpty().withMessage('Location is required').bail().isLength({ max: 199 }).withMessage('Location must be fewer than 200 characters'),
    body('date').notEmpty().withMessage('Date is required').bail().isISO8601().withMessage('Enter a valid date'),
    body('organizationId').isInt({ min: 1 }).withMessage('Select an organization')
];

// Define any controller functions
const showProjectsPage = async (req, res) => {
    const projects = await getUpcomingProjects(NUMBER_OF_UPCOMING_PROJECTS);
    const title = 'Upcoming Service Projects';

    res.render('projects', { title, projects });
};

const showProjectDetailsPage = async (req, res, next) => {
    const projectId = req.params.id;
    const projectDetails = await getProjectDetails(projectId);

    // If the project does not exist, forward a 404 error
    if (!projectDetails) {
        const err = new Error('Project Not Found');
        err.status = 404;
        return next(err);
    }

    const categories = await getCategoriesByProjectId(projectId);
    const isVolunteering = req.session?.user
        ? await isUserVolunteering(req.session.user.user_id, projectId)
        : false;
    const title = 'Service Project Details';

    res.render('project', { title, projectDetails, categories, isVolunteering });
};

const processVolunteerSignup = async (req, res, next) => {
    try {
        const project = await getProjectDetails(req.params.id);
        if (!project) {
            const err = new Error('Project Not Found');
            err.status = 404;
            return next(err);
        }
        await addVolunteer(req.session.user.user_id, project.project_id);
        req.flash('success', 'You are now volunteering for this project.');
        return res.redirect(`/project/${project.project_id}`);
    } catch (error) {
        return next(error);
    }
};

const processVolunteerRemoval = async (req, res, next) => {
    try {
        const project = await getProjectDetails(req.params.id);
        if (!project) {
            const err = new Error('Project Not Found');
            err.status = 404;
            return next(err);
        }
        await removeVolunteer(req.session.user.user_id, project.project_id);
        req.flash('success', 'You have been removed from this project.');
        return res.redirect(req.body.returnToDashboard
            ? '/dashboard'
            : `/project/${project.project_id}`);
    } catch (error) {
        return next(error);
    }
};

const showNewProjectForm = async (req, res) => res.render('new-project', { title: 'Add New Project', organizations: await getAllOrganizations() });
const processNewProjectForm = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) { errors.array().forEach(e => req.flash('error', e.msg)); return res.redirect('/new-project'); }
    await createProject(req.body.organizationId, req.body.title, req.body.description, req.body.location, req.body.date);
    req.flash('success', 'Project added successfully.');
    res.redirect('/projects');
};
const showEditProjectForm = async (req, res, next) => {
    const projectDetails = await getProjectDetails(req.params.id);
    if (!projectDetails) { const err = new Error('Project Not Found'); err.status = 404; return next(err); }
    res.render('edit-project', { title: 'Edit Service Project', projectDetails, organizations: await getAllOrganizations() });
};
const processEditProjectForm = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) { errors.array().forEach(e => req.flash('error', e.msg)); return res.redirect(`/edit-project/${req.params.id}`); }
    await updateProject(req.params.id, req.body.organizationId, req.body.title, req.body.description, req.body.location, req.body.date);
    req.flash('success', 'Project updated successfully.');
    res.redirect(`/project/${req.params.id}`);
};

// Export any controller functions
export { projectValidation, showProjectsPage, showProjectDetailsPage, processVolunteerSignup, processVolunteerRemoval, showNewProjectForm, processNewProjectForm, showEditProjectForm, processEditProjectForm };

// Import any needed model functions
import { getAllOrganizations, getOrganizationDetails } from '../models/organizations.js';
import { getProjectsByOrganizationId } from '../models/projects.js';
import { body, validationResult } from 'express-validator';
import { createOrganization, updateOrganization } from '../models/organizations.js';

const organizationValidation = [
    body('name').trim().notEmpty().withMessage('Organization name is required').bail().isLength({ min: 3, max: 150 }).withMessage('Organization name must be between 3 and 150 characters'),
    body('description').trim().notEmpty().withMessage('Description is required').bail().isLength({ max: 2000 }).withMessage('Description must be 2000 characters or fewer'),
    body('contactEmail').trim().isEmail().withMessage('Enter a valid contact email').bail().isLength({ max: 255 }).withMessage('Email must be 255 characters or fewer')
];

// Define any controller functions
const showOrganizationsPage = async (req, res) => {
    const organizations = await getAllOrganizations();
    const title = 'Our Partner Organizations';

    res.render('organizations', { title, organizations });
};

const showOrganizationDetailsPage = async (req, res, next) => {
    const organizationId = req.params.id;
    const organizationDetails = await getOrganizationDetails(organizationId);

    // If the organization does not exist, forward a 404 error
    if (!organizationDetails) {
        const err = new Error('Organization Not Found');
        err.status = 404;
        return next(err);
    }

    const projects = await getProjectsByOrganizationId(organizationId);
    const title = 'Organization Details';

    res.render('organization', { title, organizationDetails, projects });
};

const showNewOrganizationForm = (req, res) => res.render('new-organization', { title: 'Add New Organization' });
const processNewOrganizationForm = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) { errors.array().forEach(e => req.flash('error', e.msg)); return res.redirect('/new-organization'); }
    const id = await createOrganization(req.body.name, req.body.description, req.body.contactEmail, 'placeholder-logo.svg');
    req.flash('success', 'Organization added successfully.');
    res.redirect(`/organization/${id}`);
};
const showEditOrganizationForm = async (req, res, next) => {
    const organizationDetails = await getOrganizationDetails(req.params.id);
    if (!organizationDetails) { const err = new Error('Organization Not Found'); err.status = 404; return next(err); }
    res.render('edit-organization', { title: 'Edit Organization', organizationDetails });
};
const processEditOrganizationForm = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) { errors.array().forEach(e => req.flash('error', e.msg)); return res.redirect(`/edit-organization/${req.params.id}`); }
    await updateOrganization(req.params.id, req.body.name, req.body.description, req.body.contactEmail);
    req.flash('success', 'Organization updated successfully.');
    res.redirect(`/organization/${req.params.id}`);
};

// Export any controller functions
export { organizationValidation, showOrganizationsPage, showOrganizationDetailsPage, showNewOrganizationForm, processNewOrganizationForm, showEditOrganizationForm, processEditOrganizationForm };

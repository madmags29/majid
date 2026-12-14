import express from 'express';
const { body, validationResult } = require('express-validator');
import Contact from '../models/Contact';
import nodemailer from 'nodemailer';

const router = express.Router();

// Email Configuration
const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: process.env.SMTP_PORT === '465', // true for 465, false for other ports
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
    },
});

const escapeHtml = (str: string = '') =>
    str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

const sendEmail = async (data: any) => {
    console.log('--- Sending Notification Email ---');
    const safeName = escapeHtml(data.name);
    const safeEmail = escapeHtml(data.email);
    const safePhone = escapeHtml(data.phone || 'Not provided');
    const safeComment = escapeHtml(data.comment).replace(/\n/g, '<br>');
    try {
        await transporter.sendMail({
            from: `"Contact Form" <${process.env.SMTP_USER}>`,
            to: process.env.CONTACT_EMAIL || 'trip@weekendtravellers.com',
            replyTo: data.email,
            subject: `New Contact Message from ${data.name}`,
            text: `
Name: ${data.name}
Email: ${data.email}
Phone: ${data.phone || 'Not provided'}
Message: ${data.comment}
            `,
            html: `
<h3>New Contact Form Submission</h3>
<p><strong>Name:</strong> ${safeName}</p>
<p><strong>Email:</strong> ${safeEmail}</p>
<p><strong>Phone:</strong> ${safePhone}</p>
<p><strong>Message:</strong></p>
<p>${safeComment}</p>
            `,
        });
        console.log('Email sent successfully');
        return true;
    } catch (error) {
        console.error('Nodemailer error:', error);
        // We don't throw here so the DB save still succeeds in the response
        return false;
    }
};

router.post(
    '/contact',
    [
        body('name').trim().notEmpty().withMessage('Name is required'),
        body('email').isEmail().withMessage('Valid email is required'),
        body('phone').optional({ checkFalsy: true }).trim(),
        body('comment').trim().notEmpty().withMessage('Comment is required'),
        // Honeypot check
        body('website').custom((value: string) => {
            if (value) throw new Error('Spam detected');
            return true;
        }),
    ],
    async (req: any, res: any) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ success: false, errors: errors.array() });
        }

        const { name, email, phone, comment, website } = req.body;

        try {
            // 1. Save to Database (Critical)
            const newContact = new Contact({ name, email, phone, comment, website });
            await newContact.save();
            console.log('Contact message saved to DB');

            // 2. Send Email (Non-critical for success response)
            sendEmail({ name, email, phone, comment }).catch(err => {
                console.error('Background Email Error:', err);
            });

            res.json({
                success: true,
                message: 'Thank you! Your message has been received and saved.'
            });
        } catch (error) {
            console.error('Contact form submission error:', error);
            res.status(500).json({ success: false, message: 'Something went wrong. Please try again later.' });
        }
    }
);

export default router;

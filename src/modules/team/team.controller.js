const User = require('../user/models/User');
const crypto = require('crypto');
const sendEmail = require('../../utils/email');

// GET /api/team?companyId=xxx
exports.getTeam = async (req, res) => {
  try {
    const { companyId } = req.query;
    if (!companyId) {
      return res.status(400).json({ error: 'validation_error', message: 'companyId is required' });
    }
    const members = await User.find({ companyId, role: 'company_member' }).select('-password -inviteToken').sort({ createdAt: -1 });
    // Map to expected frontend format
    const mapped = members.map(m => ({
      _id: m._id,
      fullName: m.firstName + (m.lastName ? ' ' + m.lastName : ''),
      email: m.email,
      role: m.companyRole,
      customTitle: m.title,
      department: '',
      phone: m.phone,
      linkedIn: m.linkedin,
      status: m.status,
      avatarInitials: (m.firstName?.[0] || '') + (m.lastName?.[0] || ''),
    }));
    res.json(mapped);
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

// POST /api/team/invite
exports.inviteMember = async (req, res) => {
  try {
    const { email, role, contactEmail } = req.body;
    
    if (!email?.trim()) return res.status(400).json({ error: 'validation_error', message: 'Email is required' });
    if (!role)          return res.status(400).json({ error: 'validation_error', message: 'Role is required' });

    const existingUser = await User.findOne({ email: email.trim().toLowerCase() });
    if (existingUser) {
      return res.status(409).json({ error: 'duplicate', message: 'A user with this email already exists.' });
    }

    const inviteToken = crypto.randomBytes(32).toString('hex');
    const inviteExpires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    const member = await User.create({
      firstName: 'Pending',
      lastName: 'Invite',
      email: email.trim().toLowerCase(),
      password: crypto.randomBytes(16).toString('hex'), // Temporary random password
      role: 'company_member',
      companyId: req.user.id,
      companyRole: role,
      status: 'pending',
      inviteToken,
      inviteExpires,
    });

    const inviteLink = `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/team/join?token=${inviteToken}`;

    // ── Send Email Notification ──
    try {
      const inviter = await User.findById(req.user.id);
      const inviterName = inviter ? `${inviter.firstName} ${inviter.lastName}` : 'A colleague';

      // Send to contactEmail if provided, otherwise fallback to registration email
      const recipientEmail = contactEmail || member.email;

      await sendEmail({
        email: recipientEmail,
        subject: `Join ${inviterName}'s team on UnFold`,
        message: `${inviterName} has invited you to join their team on UnFold.\n\nAccept invitation here: ${inviteLink}`,
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <style>
              .container {
                max-width: 600px;
                margin: 0 auto;
                padding: 40px 20px;
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
                background-color: #ffffff;
              }
              .card {
                background: linear-gradient(145deg, #ffffff, #f3f4f6);
                border-radius: 32px;
                padding: 48px;
                box-shadow: 0 20px 50px rgba(0,0,0,0.05);
                text-align: center;
                border: 1px solid rgba(0,0,0,0.02);
              }
              .logo {
                width: 64px;
                height: 64px;
                background: linear-gradient(135deg, #7c3aed, #9333ea);
                border-radius: 18px;
                margin: 0 auto 32px;
                display: flex;
                align-items: center;
                justify-content: center;
                color: white;
                font-size: 32px;
                font-weight: 900;
              }
              h1 {
                font-size: 28px;
                font-weight: 800;
                color: #111827;
                margin-bottom: 16px;
                letter-spacing: -0.025em;
              }
              p {
                font-size: 16px;
                line-height: 1.6;
                color: #4b5563;
                margin-bottom: 32px;
              }
              .badge {
                display: inline-block;
                padding: 6px 14px;
                background-color: rgba(124, 58, 237, 0.1);
                color: #7c3aed;
                border-radius: 100px;
                font-size: 12px;
                font-weight: 700;
                text-transform: uppercase;
                letter-spacing: 0.05em;
                margin-bottom: 24px;
              }
              .btn {
                display: inline-block;
                background: linear-gradient(135deg, #7c3aed, #6d28d9);
                color: #ffffff !important;
                padding: 18px 42px;
                border-radius: 16px;
                text-decoration: none;
                font-weight: 700;
                font-size: 16px;
                box-shadow: 0 10px 20px rgba(124, 58, 237, 0.25);
                transition: transform 0.2s;
              }
              .footer {
                margin-top: 32px;
                font-size: 12px;
                color: #9ca3af;
                text-align: center;
              }
            </style>
          </head>
          <body style="margin: 0; background-color: #f9fafb;">
            <div class="container">
              <div class="card">
                <div class="logo">U</div>
                <div class="badge">Team Invitation</div>
                <h1>Welcome to the Inner Circle</h1>
                <p><strong>${inviterName}</strong> has selected you to join their elite team at UnFold as a <strong>${role}</strong>.</p>
                <a href="${inviteLink}" class="btn">Accept Invitation</a>
                <p style="margin-top: 32px; font-size: 13px; opacity: 0.6;">
                  Registration Email: <strong>${member.email}</strong>
                </p>
              </div>
              <div class="footer">
                &copy; 2026 UnFold Platform. All rights reserved.<br>
                One Microsoft Way, Redmond, WA (Demo Address)
              </div>
            </div>
          </body>
          </html>
        `
      });
    } catch (emailErr) {
      console.error('Failed to send invite email:', emailErr);
    }

    res.status(201).json({
      message: 'Invitation generated successfully.',
      inviteLink,
      member: {
        _id: member._id,
        email: member.email,
        role: member.companyRole,
        status: member.status
      }
    });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

// POST /api/team/join (Accept Invitation)
exports.acceptInvitation = async (req, res) => {
  try {
    const { token, firstName, lastName, password, title, phone, linkedIn } = req.body;

    if (!token) return res.status(400).json({ error: 'validation_error', message: 'Invalid token' });
    if (!firstName || !password) return res.status(400).json({ error: 'validation_error', message: 'First name and password are required' });

    const user = await User.findOne({ 
      inviteToken: token,
      inviteExpires: { $gt: Date.now() },
      status: 'pending'
    });

    if (!user) {
      return res.status(400).json({ error: 'invalid_token', message: 'Invitation is invalid or has expired' });
    }

    user.firstName = firstName.trim();
    user.lastName = lastName?.trim() || '';
    user.password = password;
    user.title = title?.trim() || '';
    user.phone = phone?.trim() || '';
    user.linkedin = linkedIn?.trim() || '';
    
    user.status = 'active';
    user.inviteToken = null;
    user.inviteExpires = null;
    
    await user.save();

    res.status(200).json({ success: true, message: 'Account setup complete. You can now log in.' });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

// DELETE /api/team/:id
exports.removeMember = async (req, res) => {
  try {
    const member = await User.findOneAndDelete({ _id: req.params.id, companyId: req.user.id, role: 'company_member' });
    if (!member) return res.status(404).json({ error: 'not_found', message: 'Team member not found' });
    res.json({ message: 'Team member removed' });
  } catch (err) {
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};

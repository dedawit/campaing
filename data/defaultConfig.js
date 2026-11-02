const defaultConfig = {
  accounts: {
    hg_account: {
      id: "hg_account",
      label: "HealthGrades Account (HG)",
      senderName: "Alexander Miller",
      email: "alexander@healthgradessmartmarketing.com",
      appPassword: "",
      logoDataUrl: "https://iili.io/n4Mb9vn.png",
      logoWidth: 165,
      signatureHtml: `<div style="margin-top: 24px; font-family: Arial, sans-serif; font-size: 14px; color: #111;">
  <div style="margin-bottom: 6px;">--</div>
  <table cellpadding="0" cellspacing="0" border="0" style="border-collapse: collapse;">
    <tr>
      <td style="padding-right: 18px; vertical-align: middle;">
        <img class="sig-logo-img" src="https://iili.io/n4Mb9vn.png" alt="Healthgrades Smart Marketing" width="165" style="display: block; width: 165px; height: auto; border: 0;" />
      </td>
      <td style="border-left: 2px solid #233858; padding-left: 22px; vertical-align: middle; font-family: Arial, sans-serif; color: #111; line-height: 1.45;">
        <div style="font-size: 16px; font-weight: 700;">Healthgrades Smart Marketing</div>
        <div style="font-size: 15px; font-weight: 700; margin-bottom: 14px;">Alexander Sales Representative</div>
        <div style="font-size: 14px;"><a href="mailto:alexander@healthgradessmartmarketing.com" style="color: #1a56db; text-decoration: underline; font-weight: 700;">alexander@healthgradessmartmarketing.com</a></div>
        <div style="font-size: 14px; margin-top: 4px;"><a href="https://www.hgsmartmarketing.com" target="_blank" style="color: #1a56db; text-decoration: underline; font-weight: 700;">www.hgsmartmarketing.com</a></div>
      </td>
    </tr>
  </table>
</div>`,
    },
    bc_account: {
      id: "bc_account",
      label: "Blue Collar Account (BC & Church)",
      senderName: "Oliver Brown",
      email: "oliver@blue-collar-marketing.com",
      appPassword: "",
      logoDataUrl: "https://iili.io/n4MbuZx.png",
      logoWidth: 165,
      signatureHtml: `<div style="margin-top: 24px; font-family: Arial, sans-serif; font-size: 14px; color: #111;">
  <div style="margin-bottom: 6px;">--</div>
  <table cellpadding="0" cellspacing="0" border="0" style="border-collapse: collapse;">
    <tr>
      <td style="padding-right: 18px; vertical-align: middle;">
        <img class="sig-logo-img" src="https://iili.io/n4MbuZx.png" alt="Blue Collar Marketing" width="165" style="display: block; width: 165px; height: auto; border: 0;" />
      </td>
      <td style="border-left: 2px solid #233858; padding-left: 22px; vertical-align: middle; font-family: Arial, sans-serif; color: #111; line-height: 1.45;">
        <div style="font-size: 16px; font-weight: 700; margin-bottom: 18px;">Oliver Brown</div>
        <div style="font-size: 16px; font-weight: 700; margin-bottom: 6px;">Sales Representative</div>
        <div style="font-size: 14px;"><a href="mailto:oliver@blue-collar-marketing.com" style="color: #1a56db; text-decoration: underline; font-weight: 700;">oliver@blue-collar-marketing.com</a></div>
      </td>
    </tr>
  </table>
</div>`,
    },
    sup_account: {
      id: "sup_account",
      label: "Sports Up Marketing Account (SUP)",
      senderName: "Alexander Miller",
      email: "alexander.sportsupmarketing@atlascorpinc.com",
      appPassword: "",
      logoDataUrl: "https://iili.io/n4MbNat.png",
      logoWidth: 165,
      signatureHtml: `<div style="margin-top: 24px; font-family: Arial, sans-serif; font-size: 14px; color: #111;">
  <div style="margin-bottom: 6px;">--</div>
  <table cellpadding="0" cellspacing="0" border="0" style="border-collapse: collapse;">
    <tr>
      <td style="padding-right: 18px; vertical-align: middle;">
        <img class="sig-logo-img" src="https://iili.io/n4MbNat.png" alt="Sports Up Marketing" width="165" style="display: block; width: 165px; height: auto; border: 0;" />
      </td>
      <td style="border-left: 2px solid #233858; padding-left: 22px; vertical-align: middle; font-family: Arial, sans-serif; color: #111; line-height: 1.45;">
        <div style="font-size: 16px; font-weight: 700; margin-bottom: 10px;">Sports Up Marketing</div>
        <div style="font-size: 14px;"><a href="https://parentvault.sportsupmarketing.com/" target="_blank" style="color: #1a56db; text-decoration: underline; font-weight: 700;">parentvault.sportsupmarketing.com</a></div>
      </td>
    </tr>
  </table>
</div>`,
    },
  },

  campaigns: {
    HG: {
      id: "HG",
      name: "1. HG (HealthGrades Review Management)",
      accountId: "hg_account",
      mode: "multi_row_reviews",
      columnMap: {
        businessName: "D",
        email: "F",
        phone: "G",
        reviewerName: "L",
        rating: "M",
        reviewDate: "N",
        reviewText: "P",
        reviewNote: "R",
      },
      subjectTemplate: "{{businessName}} — Lets Fix it!",
      bodyHtml: `<div style="font-family: Arial, sans-serif; font-size: 14px; line-height: 1.6; color: #222;">
  <p>Hi,</p>
  <p><strong>{{businessName}}</strong> has multiple low star and/or negative reviews affecting your business greatly. We as <strong>HGSM</strong> have proven solutions to fix this and your online presence. Below are some of these reviews and the solutions we incorporate to solve these issues.</p>
  {{reviewsList}}
  <p>No written review — 2-star rating only.</p>
  <p>These reviews are more than just negative feedback — <mark style="background-color: #fff2a8;">they are directly costing you new patients and revenue.</mark> When potential patients see negative comments, 1-star and 2-star reviews, especially complaints about communication and service, many will simply move on to another practice before ever contacting you.</p>
  <p><strong>This is something that needs to be addressed, not ignored.</strong></p>
  <p>This is how we solve these issues for our clients:</p>
  <ul>
    <li><strong>Review Removal Assistance:</strong> We identify reviews that may qualify for removal under platform guidelines and handle the reporting process on your behalf. For reviews that meet removal criteria, we can achieve up to approximately a 60% likelihood of successful removal, depending on the platform and the nature of the review.</li>
    <li><strong>Positive Review Strategy:</strong> We help strengthen your review profile by generating a consistent flow of positive feedback through our reputation-building process. By increasing the volume of positive reviews, negative reviews can gradually be pushed further down your review history—potentially to the 3rd or 4th page, where they are significantly less likely to be seen by customers browsing your most recent reviews.</li>
    <li><strong>Review Tracking:</strong> Daily monitoring across platforms like Google, Yelp, Facebook, Instagram, and industry directories, with identification of potentially fake or inappropriate reviews for removal.</li>
    <li><strong>Response Management:</strong> Professional responses within 24–48 hours, including personalized replies to positive reviews and strategic, courteous responses to negative feedback.</li>
    <li><strong>Review Outreach:</strong> Reaching out to past clients through SMS, email, and WhatsApp templates, with automated review requests and monthly follow-ups to encourage Positive authentic customer feedback.</li>
    <li><strong>Monthly Reporting:</strong> Tracking reviews gained, platform performance, sentiment analysis, and actionable recommendations to continuously improve your online reputation.</li>
  </ul>
  <p>You can see exactly how our Review Management service works in our <a href="https://www.hgsmartmarketing.com" target="_blank"><strong>Demo Vault</strong></a>. The Review Management video is the first item on the second row, where you can explore a live example of our solution.</p>
  <p>Would you be available for a quick 15-minute meeting this week to discuss how we can help improve your practice's online reputation?</p>
  <p>Best regards,</p>
</div>`,
    },

    BC: {
      id: "BC",
      name: "2. BC (Blue Collar Review Management)",
      accountId: "bc_account",
      mode: "multi_row_reviews",
      columnMap: {
        businessName: "D",
        email: "F",
        phone: "G",
        reviewerName: "L",
        rating: "M",
        reviewDate: "N",
        reviewText: "P",
        reviewNote: "R",
      },
      subjectTemplate: "{{businessName}} — Lets Fix it!",
      bodyHtml: `<div style="font-family: Arial, sans-serif; font-size: 14px; line-height: 1.6; color: #222;">
  <p>Hi,</p>
  <p><strong>{{businessName}}</strong> has multiple low star and/or negative reviews affecting your business greatly. We as <strong>BCM</strong> have proven solutions to fix this and your online presence. Below are some of these reviews and the solutions we incorporate to solve these issues.</p>
  {{reviewsList}}
  <p>No written review — 2-star rating only.</p>
  <p>These reviews are more than just negative feedback — <mark style="background-color: #fff2a8;">they are directly costing you new patients and revenue.</mark> When potential patients see negative comments, 1-star and 2-star reviews, especially complaints about communication and service, many will simply move on to another practice before ever contacting you.</p>
  <p><strong>This is something that needs to be addressed, not ignored.</strong></p>
  <p>This is how we solve these issues for our clients:</p>
  <ul>
    <li><strong>Review Removal Assistance:</strong> We identify reviews that may qualify for removal under platform guidelines and handle the reporting process on your behalf. For reviews that meet removal criteria, we can achieve up to approximately a 60% likelihood of successful removal, depending on the platform and the nature of the review.</li>
    <li><strong>Positive Review Strategy:</strong> We help strengthen your review profile by generating a consistent flow of positive feedback through our reputation-building process. By increasing the volume of positive reviews, negative reviews can gradually be pushed further down your review history—potentially to the 3rd or 4th page, where they are significantly less likely to be seen by customers browsing your most recent reviews.</li>
    <li><strong>Review Tracking:</strong> Daily monitoring across platforms like Google, Yelp, Facebook, Instagram, and industry directories, with identification of potentially fake or inappropriate reviews for removal.</li>
    <li><strong>Response Management:</strong> Professional responses within 24–48 hours, including personalized replies to positive reviews and strategic, courteous responses to negative feedback.</li>
    <li><strong>Review Outreach:</strong> Reaching out to past clients through SMS, email, and WhatsApp templates, with automated review requests and monthly follow-ups to encourage Positive authentic customer feedback.</li>
    <li><strong>Monthly Reporting:</strong> Tracking reviews gained, platform performance, sentiment analysis, and actionable recommendations to continuously improve your online reputation.</li>
  </ul>
  <p>You can see exactly how our Review Management service works in our <a href="https://www.blue-collar-marketing.com" target="_blank"><strong>Demo Vault</strong></a>. The Review Management video is the first item on the second row, where you can explore a live example of our solution.</p>
  <p>Would you be available for a quick 15-minute meeting this week to discuss how we can help improve your practice's online reputation?</p>
  <p>Best regards,</p>
</div>`,
    },

    SUP: {
      id: "SUP",
      name: "3. SUP (Sports Up Marketing - NIL / Scholarships)",
      accountId: "sup_account",
      mode: "single_row",
      columnMap: {
        email: "A",
        recipientName: "B",
        organization: "I",
      },
      useFirstNameOnly: false,
      subjectTemplate: "NIL Brand Deals/Scholarship for your student-athletes",
      bodyHtml: `<div style="font-family: Arial, sans-serif; font-size: 14px; line-height: 1.6; color: #222;">
  <p>Hi {{recipientName}},</p>
  <p>Your athlete doesn’t have to be the biggest star on the team to start building their platform. The goal is to make sure their talent, story, and potential are being presented to the right people.</p>
  <p>That’s where <strong>Sports Up Marketing</strong> comes in.</p>
  <p>We help student-athletes connect with college coaches, and pursue NIL, sponsorship, and brand opportunities through a complete athlete marketing system.</p>
  <p><strong>We Handle the Work.</strong> Your athlete gets an exclusive Marketing Director and dedicated team to build a personalized strategy, create their professional media kit, manage social media, conduct targeted outreach, and track opportunities through an interactive dashboard—all while they stay focused.</p>
  <p><mark style="background-color: #fff2a8;">We are a marketing company, not an agency! We do not take any % off NIL brand deal agreements.</mark></p>
  <p>Below is a link to our demo vault with videos that walk you through how our services work.<br>
  <a href="https://parentvault.sportsupmarketing.com/" target="_blank">https://parentvault.sportsupmarketing.com/</a></p>
  <p>Here’s how we do it:</p>
  <p>• <strong>Recruiting Outreach</strong> - Targeting outreach to college athletic directors in each level D1, D2, D3 NAIA. Creating Possible Scholarship Opportunities</p>
  <p>• <strong>NIL &amp; Brand Deal Outreach</strong> – Targeted outreach to businesses and brands to create potential NIL, sponsorship, and partnership opportunities.</p>
  <p>• <strong>Personalized Media Kit</strong> – A professional, sponsor-ready online profile featuring your athlete’s story, statistics, audience, partnerships, and highlight reels.</p>
  <p>• <strong>Professional Graphics</strong> – Branded content for gamedays, achievements, statistics, commitments, and milestones.</p>
  <p>• <strong>Highlight Reels</strong> – Short-form highlight content designed for social media and recruiting visibility.</p>
  <p>• <strong>Social Media Management</strong> – Branded content and advertising designed to strengthen your athlete’s online presence.</p>
  <p>• <strong>Outreach Tracking &amp; Dashboard</strong> – A live dashboard showing businesses, brands, and college coaches contacted, responses, and opportunity status.</p>
  <p><strong>Our services start as low as $199 Monthly.</strong></p>
  <p>If you’re interested in helping your athlete create more opportunities for recruiting, NIL, and brand partnerships, we’d love to show you how Sports Up Marketing can help.</p>
  <p>When will you be available for a brief 15-minute demonstration?</p>
  <p>Best,<br>Sports Up Marketing</p>
</div>`,
    },

    CHURCH: {
      id: "CHURCH",
      name: "4. Church (Blue Collar Church Outreach)",
      accountId: "bc_account",
      mode: "single_row",
      columnMap: {
        recipientName: "A",
        phone: "B",
        email: "C",
        city: "D",
        state: "E",
      },
      useFirstNameOnly: false,
      subjectTemplate:
        "Churches: Grow Membership, Donations & Sponsorship Opportunities",
      bodyHtml: `<div style="font-family: Arial, sans-serif; font-size: 14px; line-height: 1.6; color: #222;">
  <p>Hi {{recipientName}},</p>
  <p>We work closely with churches and faith-based organizations to help them attract new members, increase donations, secure sponsorships, and build stronger partnerships within their communities.</p>
  <p>People are no longer relying only on word of mouth or local recommendations. If your church isn't easy to find online or doesn't offer convenient ways to donate, register, and participate, you could be missing opportunities to reach new members, connect with local businesses, and generate additional financial support for your ministry.</p>
  <p>At <strong>Blue Collar Marketing</strong>, we help churches attract new members, increase donations, and secure sponsorships and partnerships with local and regional businesses. Through targeted business outreach and digital marketing solutions, we help connect your church with potential sponsors, donors, and community partners who can support your mission and initiatives.</p>
  <p>If you'd like to see our services in action, we've included the Demo Vault link below, which demonstrates real examples of the solutions we provide.<br>
  <a href="https://www.blue-collar-marketing.com" target="_blank"><strong>Click on the link</strong></a></p>
  <p>Our services include:</p>
  <ul>
    <li><strong>Google Business Profile Optimization:</strong> Help more people discover your church through Google Search and Maps, find service times and directions, explore upcoming events, and connect with your congregation.</li>
    <li><strong>Review Management:</strong> Monitor online reviews, respond to feedback, and encourage authentic reviews from satisfied visitors and members to strengthen your church's reputation and build trust with prospective members and supporters. We also offer negative review removal and replacement services to help address harmful reviews that may damage your church’s online reputation. With ongoing monitoring and a 24-hour turnaround to address new negative reviews, we help you stay ahead of potential reputation issues.</li>
    <li><strong>SEO &amp; AIO Optimization:</strong> Help your church become more visible in traditional search engines and AI-powered platforms when people search for churches, worship services, community programs, or opportunities to get involved.</li>
    <li><strong>Livestreaming &amp; Video Solutions:</strong> Reach people beyond your church building by livestreaming Sunday services, Bible studies, prayer meetings, and special events. Share recordings and past services so members and supporters can stay connected wherever they are.</li>
    <li><strong>Social Media Management:</strong> Promote church activities, share messages and livestreams, highlight community initiatives, attract new members, and showcase opportunities for individuals and businesses to support your mission.</li>
    <li><strong>Outreach &amp; Email Campaigns:</strong> We reach out directly to local and regional businesses on your church’s behalf for donation opportunities, secure event and program sponsorships, and establish partnerships that support your church’s mission.</li>
    <li><strong>Custom Website Development:</strong> Give your church a professional online presence where visitors can explore your mission, find service information, discover ministries, view events, learn about sponsorship opportunities, and contribute to your church.</li>
    <li><strong>Online Donations, Registration &amp; Payment Solutions:</strong> Make it easy for members and supporters to donate, contribute to specific church projects, register for events, and pay applicable fees directly from their phones or computers, wherever they are. Convenient online giving allows people to support your church from the comfort of their homes, while digital donation confirmations or receipts can help eligible donors maintain records for tax purposes, subject to applicable tax laws.</li>
  </ul>
  <p><strong>Services starting from $200.00.</strong></p>
  <p>Would you be available for a quick 15-minute meeting this week to discuss how we can help your church attract more members, increase donations, and build valuable sponsorships and community partnerships?</p>
  <p>Best regards,<br>Blue Collar Marketing</p>
</div>`,
    },
  },

  settings: {
    delaySecondsMin: 5,
    delaySecondsMax: 10,
  },
};

module.exports = defaultConfig;

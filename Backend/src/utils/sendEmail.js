const nodemailer =  require("nodemailer")

const transporter = nodemailer.createTransport({
    service:"gmail",
    auth:{
        user:process.env.EMAIL_USER,
        pass:process.env.EMAIL_PASS
    }
})

async function sendEmail({to,subject,html}) {
    try{
     await transporter.sendMail({
        from:`Soft Knot Crochet  <${process.env.EMAIL_USER}>`,
        to,
        subject,
        html
     })

     console.log("Email sent successfully")
    }catch(error){
    console.log("Email Error:", error);
    throw error;
    }
}

module.exports = sendEmail;

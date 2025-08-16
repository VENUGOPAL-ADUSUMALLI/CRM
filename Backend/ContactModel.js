import mongoose from 'mongoose'

const ContactModelSchema = {
    name: { 
        type: String, 
        required: true 
    },
    email: { 
        type: String, 
        required: true, 
        unique: true 
    },
    phone: String,
    company: String,
    tags: [
        { type: ObjectId, ref: 'Tag' 
        }],
    notes: String,
    createdBy: { 
        type: ObjectId, ref: 'User'
     },
    createdAt: Date,
    updatedAt: Date,
    lastInteraction: Date
}
const contactSchema = new mongoose.Schema(ContactModelSchema);
const ContactModel = mongoose.model("UserModal", contactSchema);
export default ContactModel
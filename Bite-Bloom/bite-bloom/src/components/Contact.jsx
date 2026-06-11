import { useState } from "react";
import { useToast } from "../components/Toast";
import { Editor } from "@tinymce/tinymce-react";

export default function Contact() {
  const [formData, setFormData] = useState({ name: "", email: "", message: "" });
  const { showToast } = useToast();

  const handleSubmit = (e) => {
    e.preventDefault();
    const plainMessage = formData.message.replace(/<[^>]*>/g, "").trim();
    if (!formData.name || !formData.email || !plainMessage) {
      showToast("Please fill all fields.", "error");
      return;
    }

    const newMessage = {
      ...formData,
      id: Date.now().toString(),
      createdAt: new Date().toISOString()
    };

    const existing = JSON.parse(localStorage.getItem("bitebloom_contact_messages") || "[]");
    localStorage.setItem("bitebloom_contact_messages", JSON.stringify([...existing, newMessage]));

    showToast("Message sent successfully!", "success");
    setFormData({ name: "", email: "", message: "" });
  };

  return (
    <div className="min-h-screen bg-[#1a0d07] text-white px-6 py-16">

      {/* Title */}
      <div className="text-center mb-12">
        <p className="text-orange-400 font-medium">Get In Touch</p>
        <h1 className="text-4xl font-bold mt-2">
          Contact <span className="text-orange-500">Us</span>
        </h1>
        <p className="text-gray-400 mt-4 max-w-2xl mx-auto">
          Have questions or need help? Reach out to our team anytime.
        </p>
      </div>

      {/* Contact Form */}
      <div className="max-w-3xl mx-auto bg-[#2a140c] p-8 rounded-xl shadow-lg">

        <form onSubmit={handleSubmit} className="space-y-6">

          {/* Name */}
          <div>
            <label className="block mb-2 text-sm text-gray-300">Full Name</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              placeholder="Enter your name"
              className="w-full p-3 rounded-lg bg-[#1a0d07] border border-gray-600 focus:outline-none focus:border-orange-400"
            />
          </div>

          {/* Email */}
          <div>
            <label className="block mb-2 text-sm text-gray-300">Email</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({...formData, email: e.target.value})}
              placeholder="Enter your email"
              className="w-full p-3 rounded-lg bg-[#1a0d07] border border-gray-600 focus:outline-none focus:border-orange-400"
            />
          </div>

          {/* Message - TinyMCE Rich Editor */}
          <div>
            <label className="block mb-2 text-sm text-gray-300">Message</label>
            <div className="rounded-lg overflow-hidden border border-gray-600">
              <Editor
                tinymceScriptSrc="/tinymce/tinymce.min.js"
                value={formData.message}
                onEditorChange={(newContent) => setFormData({ ...formData, message: newContent })}
                init={{
                  height: 260,
                  menubar: false,
                  branding: false,
                  promotion: false,
                  skin: "oxide-dark",
                  content_css: "dark",
                  plugins: [
                    "advlist autolink lists link charmap",
                    "searchreplace visualblocks",
                    "paste wordcount"
                  ],
                  toolbar: "undo redo | bold italic underline | bullist numlist | removeformat",
                  placeholder: "Write your message here...",
                  content_style:
                    "body { font-family: Inter, Helvetica, Arial, sans-serif; font-size: 14px; background-color: #1a0d07; color: #fff; }"
                }}
              />
            </div>
          </div>

          {/* Button */}
          <button
            type="submit"
            className="w-full bg-orange-500 py-3 rounded-full hover:bg-orange-600 transition"
          >
            Send Message
          </button>

        </form>

      </div>
    </div>
  );
}
import React from 'react';
import Header from './Header';

const TermsOfService: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Header />
      <main className="flex-grow container mx-auto px-4 py-12 max-w-4xl">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 md:p-12">
          <h1 className="text-3xl font-bold text-gray-900 mb-6">Terms of Service Agreement</h1>
          <p className="text-gray-600 mb-4">Last updated: June 11, 2026</p>
          
          <section className="mb-8">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">1. Acceptance of Terms</h2>
            <p className="text-gray-600 leading-relaxed">
              By accessing or using Balóchi-Látini AI Translation, you agree to be bound by these Terms of Service. If you do not agree to all of these terms, do not use our services.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">2. Description of Service</h2>
            <p className="text-gray-600 leading-relaxed">
              We provide AI-powered translation services between English and Balochi (Latin script). These services are provided "as is" and may be updated or changed at any time.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">3. Use of Service</h2>
            <p className="text-gray-600 leading-relaxed mb-4">
              You agree to use the service only for lawful purposes. You are responsible for any content you submit for translation.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">4. Accuracy of Translations</h2>
            <p className="text-gray-600 leading-relaxed">
              While we strive for accuracy, AI translations can make mistakes. We do not guarantee the accuracy, completeness, or usefulness of any translation provided by our service.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">5. Intellectual Property</h2>
            <p className="text-gray-600 leading-relaxed">
              The service and its original content, features, and functionality are owned by Balóchi-Látini AI and are protected by international copyright, trademark, patent, trade secret, and other intellectual property or proprietary rights laws.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">6. Contact Information</h2>
            <p className="text-gray-600 leading-relaxed">
              Questions about the Terms of Service should be sent to us at <a href="mailto:shehzadkhalid04@gmail.com" className="text-blue-600 hover:underline">shehzadkhalid04@gmail.com</a>.
            </p>
          </section>
        </div>
      </main>
      <footer className="py-6 border-t border-gray-200 bg-white text-center text-sm text-gray-500">
        © 2026 Balóchi-Látini AI. All rights reserved.
      </footer>
    </div>
  );
};

export default TermsOfService;

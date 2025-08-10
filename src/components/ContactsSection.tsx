import React, { useState } from 'react';
import { Upload, X, Globe } from 'lucide-react';
import CountrySelect from './CountrySelect';

interface Contact {
  id: string;
  phone: string;
  countryCode: string;
}

interface ContactsSectionProps {
  contacts: Contact[];
  onContactsUpdate: (contacts: Contact[]) => void;
}

const ContactsSection: React.FC<ContactsSectionProps> = ({ contacts, onContactsUpdate }) => {
  const [countryCode, setCountryCode] = useState('+91');
  const [phoneNumber, setPhoneNumber] = useState('');

  const handleAddContact = () => {
    if (!phoneNumber.trim()) return;

    const newContact: Contact = {
      id: `contact_${Date.now()}`,
      phone: phoneNumber.trim(),
      countryCode,
    };

    onContactsUpdate([...contacts, newContact]);
    setPhoneNumber('');
  };

  const handleRemoveContact = (id: string) => {
    onContactsUpdate(contacts.filter(contact => contact.id !== id));
  };

  const handleFileImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const lines = content.split('\n').filter(line => line.trim());
        
        const newContacts: Contact[] = lines.map((line, index) => {
          const phone = line.trim().replace(/[^\d+]/g, '');
          return {
            id: `imported_${Date.now()}_${index}`,
            phone: phone.startsWith('+') ? phone.substring(3) : phone,
            countryCode: phone.startsWith('+') ? '+' + phone.substring(1, 3) : countryCode,
          };
        });

        onContactsUpdate([...contacts, ...newContacts]);
      } catch (error) {
        alert('Failed to parse file. Please ensure it contains phone numbers.');
      }
    };

    reader.readAsText(file);
    event.target.value = '';
  };

  return (
    <div className="section">
      <h3 className="section-title">Contacts</h3>
      
      <div className="phone-input-group">
        <CountrySelect value={countryCode} onChange={setCountryCode} />
        <input
          type="tel"
          value={phoneNumber}
          onChange={(e) => setPhoneNumber(e.target.value)}
          placeholder="Enter phone number"
          className="phone-input"
          onKeyPress={(e) => e.key === 'Enter' && handleAddContact()}
        />
        <button onClick={handleAddContact} className="add-btn">Add</button>
      </div>

      <div className="import-section">
        <label htmlFor="file-import" className="import-btn">
          <Upload size={16} />
          Import
        </label>
        <input
          id="file-import"
          type="file"
          accept=".csv,.xlsx,.txt"
          onChange={handleFileImport}
          style={{ display: 'none' }}
        />
      </div>

      {contacts.length > 0 && (
        <div className="contacts-list">
          <div className="contacts-header">
            <span>Contacts ({contacts.length})</span>
          </div>
          <div className="contacts-scroll">
            {contacts.map((contact) => (
              <div key={contact.id} className="contact-item">
                <span className="contact-phone">
                  {contact.countryCode} {contact.phone}
                </span>
                <button
                  onClick={() => handleRemoveContact(contact.id)}
                  className="remove-btn"
                >
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ContactsSection;
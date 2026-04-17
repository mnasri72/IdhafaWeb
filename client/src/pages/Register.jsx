import { useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { getProfilePath } from '../utils/roleHelpers';
import { useAuth } from '../context/AuthContext';
import { BASE_URL } from '../services/api';
import PasswordInput from '../components/PasswordInput';
import { countries } from '../utils/countries';

const Register = () => {
  const [searchParams] = useSearchParams();
  const referralCode = searchParams.get('ref');

  const [selectedRole, setSelectedRole] = useState(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [loading, setLoading] = useState(false);
  const [keywords, setKeywords] = useState([]);
  const [keywordInput, setKeywordInput] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [customDomain, setCustomDomain] = useState('');
  const [showCustomDomainInput, setShowCustomDomainInput] = useState(false);
  const [checkingCIN, setCheckingCIN] = useState(false);

  // Email verification states
  const [verificationCode, setVerificationCode] = useState('');
  const [sendingCode, setSendingCode] = useState(false);
  const [codeVerified, setCodeVerified] = useState(false);
  const [verifyingCode, setVerifyingCode] = useState(false);
  const [codeSentMessage, setCodeSentMessage] = useState('');
  const [codeResendCountdown, setCodeResendCountdown] = useState(0);

  // WhatsApp OTP verification states
  const [whatsappOTP, setWhatsappOTP] = useState('');
  const [sendingWhatsappOTP, setSendingWhatsappOTP] = useState(false);
  const [whatsappVerified, setWhatsappVerified] = useState(false);
  const [verifyingWhatsappOTP, setVerifyingWhatsappOTP] = useState(false);
  const [whatsappSentMessage, setWhatsappSentMessage] = useState('');
  const [whatsappResendCountdown, setWhatsappResendCountdown] = useState(0);

  const { register } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    // Step 1 fields
    photo: null,
    firstName: '',
    lastName: '',
    cin: '',
    fiscalId: '', // For companies
    civilite: 'Monsieur',
    adresse: '',
    dateNaissance: '',
    ville: '',
    // Student-only step 1 fields
    statutSocial: '',
    email: '',
    phone: '',
    vehicule: '',
    // Step 2 fields
    email2: '', // For trainer/company step 2
    phone2: '',
    siteInternet: '',
    vehicule2: '',
    statutSocial2: '',
    nationality: 'Tunisie',
    // Step 3 fields
    domaine: '',
    motsCles: [],
    password: '',
    confirmPassword: ''
  });

  const roleCards = [
    {
      id: 'student',
      title: 'Étudiant / Stagiaire',
      description: 'Accédez à des formations professionnelles et développez vos compétences',
      icon: '🎓'
    },
    {
      id: 'trainer',
      title: 'Formateur',
      description: 'Partagez votre expertise et créez vos propres formations',
      icon: '👨‍🏫'
    },
    {
      id: 'company',
      title: 'Entreprise',
      description: 'Publiez vos appels d\'offres et trouvez les meilleurs talents',
      icon: '🏢'
    },
    {
      id: 'organisme',
      title: 'Organisme de Formation',
      description: 'Gérez vos formations et trouvez les meilleurs formateurs',
      icon: '🏛️'
    }
  ];

  const tunisianCities = [
    'Tunis', 'Ariana', 'Ben Arous', 'Manouba', 'Sfax', 'Sousse', 'Kairouan', 'Kasserine',
    'Sidi Bouzid', 'Gabès', 'Médenine', 'Tataouine', 'Gafsa', 'Tozeur', 'Kébili',
    'Jendouba', 'Le Kef', 'Siliana', 'Bizerte', 'Nabeul', 'Seliana', 'Zaghouan', 'Mahdia', 'Monastir'
  ];

  const domains = [
    'Informatique',
    'Marketing',
    'Finance',
    'Ressources Humaines',
    'Ventes',
    'Industrie',
    'Construction',
    'Santé',
    'Education',
    'Autre'
  ];

  const getTotalSteps = () => {
    return selectedRole === 'student' ? 2 : 4; // +1 for OTP verification step
  };

  const getCurrentStepLabel = () => {
    const total = getTotalSteps();
    if (selectedRole === 'student') {
      if (currentStep === 1) {
        return `Étape ${currentStep}/${total} : Vérification du contact`;
      }
      return `Étape ${currentStep}/${total} : Informations personnelles`;
    }

    if (currentStep === 1) {
      return `Étape ${currentStep}/${total} : Vérification du contact`;
    } else if (currentStep === 2) {
      return `Étape ${currentStep}/${total} : Informations personnelles`;
    } else if (currentStep === 3) {
      return `Étape ${currentStep}/${total} : Informations professionnelles`;
    } else {
      return `Étape ${currentStep}/${total} : Compétences`;
    }
  };

  const validateStep1 = () => {
    const newErrors = {};

    if (!formData.photo) newErrors.photo = 'Photo requise';
    if (!formData.firstName.trim()) newErrors.firstName = 'Prénom requis';
    if (!formData.lastName.trim()) newErrors.lastName = 'Nom requis';
    if (formData.cin.trim() && (selectedRole === 'company' || selectedRole === 'organisme') && !/^\d{7}[A-Za-z]$/.test(formData.cin.trim())) {
      newErrors.cin = 'Format invalide. Utilisez: 7 chiffres + 1 lettre (ex: 1234567R)';
    }
    if (selectedRole === 'company' || selectedRole === 'organisme') {
      if (formData.fiscalId.trim() && !/^\d{7}[A-Za-z]$/.test(formData.fiscalId.trim())) {
        newErrors.fiscalId = 'Format invalide. Utilisez: 7 chiffres + 1 lettre (ex: 1234567R)';
      }
    }
    if (!formData.civilite) newErrors.civilite = 'Civilité requise';
    if (!formData.ville) newErrors.ville = 'Ville requise';

    if (selectedRole === 'student') {
      if (!formData.statutSocial) newErrors.statutSocial = 'Statut social requis';
      if (!formData.email.trim()) newErrors.email = 'Email requis';
      if (formData.email && !formData.email.includes('@')) newErrors.email = 'Email invalide';
      if (!formData.phone.trim()) newErrors.phone = 'Téléphone requis';
      if (!formData.vehicule) newErrors.vehicule = 'Veuillez indiquer si vous êtes véhiculé';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const checkCINUniqueness = async () => {
    const cinToCheck = (selectedRole === 'company' || selectedRole === 'organisme')
      ? formData.fiscalId
      : formData.cin;

    if (!cinToCheck) return true;

    try {
      const response = await fetch(`${BASE_URL}/api/auth/check-cin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cin: cinToCheck,
          role: selectedRole
        })
      });

      const data = await response.json();

      if (!response.ok) {
        const errorKey = (selectedRole === 'company' || selectedRole === 'organisme') ? 'fiscalId' : 'cin';
        setErrors((prev) => ({
          ...prev,
          [errorKey]: data.error || 'Ce CIN/Matricule est déjà utilisé. Vous ne pouvez vous inscrire qu\'une seule fois.'
        }));
        return false;
      }

      return true;
    } catch (err) {
      const errorKey = (selectedRole === 'company' || selectedRole === 'organisme') ? 'fiscalId' : 'cin';
      setErrors((prev) => ({
        ...prev,
        [errorKey]: 'Erreur lors de la vérification. Veuillez réessayer.'
      }));
      return false;
    }
  };

  const validateStep2 = () => {
    const newErrors = {};

    if (!formData.statutSocial2) newErrors.statutSocial2 = 'Statut social requis';
    if (!formData.email2.trim()) newErrors.email2 = 'Email requis';
    if (formData.email2 && !formData.email2.includes('@')) newErrors.email2 = 'Email invalide';
    if (selectedRole !== 'company' && selectedRole !== 'organisme' && selectedRole !== 'trainer' && !formData.phone2.trim()) {
      newErrors.phone2 = 'Téléphone requis';
    }
    if (selectedRole !== 'company' && selectedRole !== 'organisme' && !formData.vehicule2) {
      newErrors.vehicule2 = 'Veuillez indiquer si vous êtes véhiculé';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateStep3 = () => {
    const newErrors = {};

    // Determine final domain value
    const finalDomain = formData.domaine === 'Autre' ? customDomain : formData.domaine;

    console.log('Validating Step 3:');
    console.log('- domaine (selected):', formData.domaine);
    console.log('- customDomain (input):', customDomain);
    console.log('- Final domain:', finalDomain);
    console.log('- termsAccepted:', termsAccepted);
    console.log('- password:', formData.password ? `${formData.password.length} chars` : 'empty');
    console.log('- confirmPassword:', formData.confirmPassword ? `${formData.confirmPassword.length} chars` : 'empty');
    console.log('- passwords match:', formData.password === formData.confirmPassword);
    console.log('- codeVerified:', codeVerified);

    // Validate domain: either a predefined domain or custom domain must be filled
    if (!finalDomain || !finalDomain.trim()) {
      newErrors.domaine = 'Domaine requis';
      console.error('❌ Missing domain');
    }

    if (!termsAccepted) {
      newErrors.terms = 'Vous devez accepter les conditions générales';
      console.error('❌ Terms not accepted');
    }
    if (!formData.password.trim()) {
      newErrors.password = 'Mot de passe requis';
      console.error('❌ Password is empty');
    }
    if (formData.password.length < 6) {
      newErrors.password = 'Le mot de passe doit contenir au moins 6 caractères';
      console.error('❌ Password too short:', formData.password.length, 'chars');
    }
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Les mots de passe ne correspondent pas';
      console.error('❌ Passwords do not match');
    }

    console.log('Step 3 validation errors:', newErrors);
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = async () => {
    let isValid = false;

    // Step 1: OTP Verification - Email required, Phone optional
    if (currentStep === 1) {
      if (!codeVerified) {
        setSubmitError('Veuillez vérifier votre email');
        return;
      }
      setSubmitError('');
      isValid = true;
    }
    // Step 2: Personal Information (old step 1)
    else if (currentStep === 2) {
      isValid = validateStep1();

      if (isValid) {
        // Check CIN/Matricule uniqueness before moving to next step
        setCheckingCIN(true);
        const cinIsUnique = await checkCINUniqueness();
        setCheckingCIN(false);

        if (!cinIsUnique) {
          return;
        }
      }
    }
    // Step 3: Professional Information (old step 2) - only for trainers/companies
    else if (currentStep === 3 && selectedRole !== 'student') {
      isValid = validateStep2();
    }

    if (isValid) {
      setCurrentStep(currentStep + 1);
      setErrors({});
    }
  };

  const handlePrev = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
      setErrors({});
    }
  };

  const handleAddKeyword = (e) => {
    if (e.key === 'Enter' && keywordInput.trim()) {
      e.preventDefault();
      if (!keywords.includes(keywordInput.trim())) {
        setKeywords([...keywords, keywordInput.trim()]);
      }
      setKeywordInput('');
    }
  };

  const handleRemoveKeyword = (index) => {
    setKeywords(keywords.filter((_, i) => i !== index));
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData({ ...formData, photo: reader.result });
        setErrors({ ...errors, photo: '' });
      };
      reader.readAsDataURL(file);
    }
  };

  // Send verification code to email
  const handleSendVerificationCode = async () => {
    const email = selectedRole === 'student' ? formData.email : formData.email2;

    if (!email) {
      setErrors(prev => ({ ...prev, email: 'Email is required' }));
      return;
    }

    setSendingCode(true);
    setCodeSentMessage('');
    setErrors(prev => ({ ...prev, verificationCode: '' }));

    try {
      const response = await fetch(`${BASE_URL}/api/auth/send-verification-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });

      const data = await response.json();

      if (!response.ok) {
        // Display specific error message from server
        const errorMsg = data.error || 'Erreur lors de l\'envoi du code';
        console.error('Verification code error:', errorMsg);
        setErrors(prev => ({ ...prev, verificationCode: errorMsg }));
        return;
      }

      // Success: show confirmation message and start countdown timer
      setCodeSentMessage('✓ Code envoyé avec succès! Vérifiez votre email.');
      setCodeResendCountdown(60);
      setVerificationCode('');
      setCodeVerified(false);

      // Countdown timer for resend button (allows user to request new code after 60 seconds)
      const interval = setInterval(() => {
        setCodeResendCountdown(prev => {
          if (prev <= 1) {
            clearInterval(interval);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } catch (error) {
      console.error('Network error sending verification code:', error);
      setErrors(prev => ({ ...prev, verificationCode: 'Erreur réseau - vérifiez votre connexion' }));
    } finally {
      setSendingCode(false);
    }
  };

  // Verify the code submitted by user
  const handleVerifyCode = async () => {
    const email = selectedRole === 'student' ? formData.email : formData.email2;

    if (!verificationCode) {
      setErrors(prev => ({ ...prev, verificationCode: 'Code requis' }));
      return;
    }

    setVerifyingCode(true);

    try {
      const response = await fetch(`${BASE_URL}/api/auth/verify-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          code: verificationCode
        })
      });

      const data = await response.json();

      if (!response.ok) {
        setErrors(prev => ({ ...prev, verificationCode: data.error || 'Erreur lors de la vérification' }));
        return;
      }

      setCodeVerified(true);
      setErrors(prev => ({ ...prev, verificationCode: '' }));
    } catch (error) {
      setErrors(prev => ({ ...prev, verificationCode: 'Erreur lors de la vérification du code' }));
    } finally {
      setVerifyingCode(false);
    }
  };

  // Send WhatsApp OTP
  const handleSendWhatsappOTP = async () => {
    const phone = selectedRole === 'student' ? formData.phone : formData.phone2;

    if (!phone) {
      setErrors(prev => ({ ...prev, phone: 'Numéro de téléphone requis' }));
      return;
    }

    setSendingWhatsappOTP(true);
    setWhatsappSentMessage('');
    setErrors(prev => ({ ...prev, whatsappOTP: '' }));

    try {
      const response = await fetch(`${BASE_URL}/api/auth/send-whatsapp-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone })
      });

      const data = await response.json();

      if (!response.ok) {
        const errorMsg = data.error || 'Erreur lors de l\'envoi du code WhatsApp';
        console.error('WhatsApp OTP error:', errorMsg);
        setErrors(prev => ({ ...prev, whatsappOTP: errorMsg }));
        return;
      }

      setWhatsappSentMessage('✓ Code envoyé par SMS! Vérifiez votre téléphone.');
      setWhatsappResendCountdown(60);
      setWhatsappOTP('');
      setWhatsappVerified(false);

      const interval = setInterval(() => {
        setWhatsappResendCountdown(prev => {
          if (prev <= 1) {
            clearInterval(interval);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } catch (error) {
      console.error('Network error sending WhatsApp OTP:', error);
      setErrors(prev => ({ ...prev, whatsappOTP: 'Erreur réseau - vérifiez votre connexion' }));
    } finally {
      setSendingWhatsappOTP(false);
    }
  };

  // Verify WhatsApp OTP
  const handleVerifyWhatsappOTP = async () => {
    const phone = selectedRole === 'student' ? formData.phone : formData.phone2;

    if (!whatsappOTP) {
      setErrors(prev => ({ ...prev, whatsappOTP: 'Code requis' }));
      return;
    }

    setVerifyingWhatsappOTP(true);

    try {
      const response = await fetch(`${BASE_URL}/api/auth/verify-whatsapp-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone,
          otp: whatsappOTP
        })
      });

      const data = await response.json();

      if (!response.ok) {
        setErrors(prev => ({ ...prev, whatsappOTP: data.error || 'Code invalide' }));
        return;
      }

      setWhatsappVerified(true);
      setErrors(prev => ({ ...prev, whatsappOTP: '' }));
      setWhatsappSentMessage('✓ Numéro vérifié avec succès!');
    } catch (error) {
      setErrors(prev => ({ ...prev, whatsappOTP: 'Erreur lors de la vérification du code' }));
    } finally {
      setVerifyingWhatsappOTP(false);
    }
  };

  const handleRoleSelect = (roleId) => {
    setSelectedRole(roleId);
    setCurrentStep(1);
    setErrors({});
    setSubmitError('');
    setKeywords([]);
    setTermsAccepted(false);
    setCodeVerified(false);
    setVerificationCode('');
    setCodeSentMessage('');
    setCodeResendCountdown(0);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    console.log('handleSubmit called for role:', selectedRole);

    // Both email and WhatsApp must be verified for ALL roles
    // Email verification mandatory
    if (!codeVerified) {
      console.log('Email not verified');
      setSubmitError('Veuillez vérifier votre email avant de continuer');
      return;
    }
    console.log('Email verified, proceeding (Phone is optional)');

    console.log('Email and WhatsApp verified');

    // Validate step 2 (personal info) for all roles
    if (!validateStep1()) {
      console.log('Personal info validation failed');
      return;
    }

    // For trainers and companies: also validate step 4 (competences)
    if (selectedRole !== 'student') {
      if (!validateStep3()) {
        console.log('Competences validation failed');
        return;
      }
    }

    setLoading(true);

    try {
      const submissionData = {
        role: selectedRole,
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: selectedRole === 'student' ? formData.email : formData.email2,
        phone: selectedRole === 'student' ? formData.phone : formData.phone2,
        cin: formData.cin,
        civilite: formData.civilite,
        adresse: formData.adresse,
        dateNaissance: formData.dateNaissance,
        ville: formData.ville,
        vehicule: selectedRole === 'student' ? formData.vehicule : formData.vehicule2,
        statutSocial: selectedRole === 'student' ? formData.statutSocial : formData.statutSocial2,
        password: formData.password,
        confirmPassword: formData.confirmPassword,
        siteInternet: formData.siteInternet || null,
        emailVerified: codeVerified,
        referralCode: referralCode || null,
        ...(selectedRole !== 'student' && {
          photo: formData.photo,
          domaine: customDomain || formData.domaine,
          motsCles: keywords,
          nationality: formData.nationality
        }),
        ...(selectedRole === 'company' && {
          companyName: formData.lastName,
          fiscalId: formData.fiscalId,
          domain: customDomain || formData.domaine
        }),
        ...(selectedRole === 'organisme' && {
          organismeName: formData.lastName,
          fiscalId: formData.fiscalId,
          domain: customDomain || formData.domaine,
          address: formData.adresse,
          website: formData.siteInternet
        }),
        nationality: formData.nationality
      };
      console.log('Submission data:', submissionData);
      console.log('Role:', selectedRole, 'emailVerified:', submissionData.emailVerified);

      console.log('Calling register function');
      const user = await register(submissionData);
      console.log('Register successful, navigating to dashboard');
      navigate(getProfilePath(user));
    } catch (err) {
      console.error('Registration error:', err);
      console.error('Error response:', err.response?.data);

      // Handle validation errors from backend
      if (err.response?.data?.errors && Array.isArray(err.response.data.errors)) {
        const errorMessages = err.response.data.errors
          .map(e => `${e.path || e.param}: ${e.msg}`)
          .join('\n');
        console.error('Validation errors:', errorMessages);
        setSubmitError(err.response?.data?.message || errorMessages || 'Erreurs de validation');
      } else {
        setSubmitError(err.response?.data?.error || err.response?.data?.message || 'Échec de l\'inscription. Veuillez réessayer.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (!selectedRole) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50/30 to-indigo-50/30 py-12 px-4 relative overflow-hidden">
        {/* Background Elements */}
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
          <div className="absolute top-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-200/40 rounded-full blur-[120px] animate-pulse"></div>
          <div className="absolute bottom-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-200/40 rounded-full blur-[120px] animate-pulse" style={{ animationDelay: '2s' }}></div>
        </div>

        <div className="max-w-6xl mx-auto relative z-10">
          <div className="text-center mb-12">
            <h1 className="text-5xl font-black text-slate-900 mb-4 drop-shadow-sm">Rejoignez AL-IDHAFA</h1>
            <p className="text-xl text-slate-600 font-medium italic">Choisissez votre type de compte pour commencer</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {roleCards.map((card) => (
              <button
                key={card.id}
                onClick={() => handleRoleSelect(card.id)}
                className="group bg-white rounded-2xl shadow-md hover:shadow-2xl p-8 text-left transition-all duration-300 transform hover:scale-105 cursor-pointer border border-gray-100"
              >
                <div className="text-6xl mb-6 group-hover:scale-110 transition-transform">{card.icon}</div>
                <h3 className="text-2xl font-bold text-gray-900 mb-3">{card.title}</h3>
                <p className="text-gray-600 mb-6">{card.description}</p>
                <div className="inline-flex items-center text-teal-600 font-semibold group-hover:translate-x-2 transition-transform">
                  Commencer <span className="ml-2">→</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50/30 to-indigo-50/30 py-12 px-4 relative overflow-hidden">
      {/* Background Elements */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-200/40 rounded-full blur-[120px] animate-pulse"></div>
        <div className="absolute bottom-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-200/40 rounded-full blur-[120px] animate-pulse" style={{ animationDelay: '2s' }}></div>
      </div>

      <div className="max-w-3xl mx-auto relative z-10">
        {/* Step Indicator */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-3xl font-black text-slate-900">{getCurrentStepLabel()}</h1>
            <button
              onClick={() => {
                setSelectedRole(null);
                setCurrentStep(1);
              }}
              className="text-gray-500 hover:text-gray-700 text-2xl"
            >
              ←
            </button>
          </div>

          {/* Progress Bar */}
          {getTotalSteps() > 1 && (
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-teal-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${(currentStep / getTotalSteps()) * 100}%` }}
              ></div>
            </div>
          )}
        </div>

        {/* Form Card */}
        <div className="bg-white rounded-2xl shadow-lg p-8 mb-6">
          {submitError && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
              {submitError}
            </div>
          )}

          <form onSubmit={currentStep === getTotalSteps() ? handleSubmit : (e) => e.preventDefault()} className="space-y-6">
            {/* STEP 1: Email + Phone + OTP Verification */}
            {currentStep === 1 && (
              <div className="space-y-6">
                <div className="bg-gradient-to-r from-teal-50 to-blue-50 border border-teal-200 rounded-xl p-6">
                  <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                    🔐 Vérification de votre contact
                  </h3>
                  <p className="text-gray-600 mb-6">
                    Pour sécuriser votre compte, veuillez vérifier votre email et votre numéro de téléphone.
                  </p>

                  {/* Email Input */}
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">Email *</label>
                    <div className="flex gap-2">
                      <input
                        type="email"
                        value={selectedRole === 'student' ? formData.email : formData.email2}
                        onChange={(e) => setFormData({
                          ...formData,
                          [selectedRole === 'student' ? 'email' : 'email2']: e.target.value
                        })}
                        disabled={codeVerified}
                        className={`flex-1 px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 ${codeVerified ? 'bg-green-50 border-green-300' : errors.email ? 'border-red-300' : 'border-gray-300'
                          }`}
                        placeholder="votre.email@exemple.com"
                      />
                      {!codeVerified ? (
                        <button
                          type="button"
                          onClick={handleSendVerificationCode}
                          disabled={sendingCode || codeResendCountdown > 0}
                          className="px-4 py-3 bg-teal-600 text-white rounded-lg hover:bg-teal-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-sm whitespace-nowrap"
                        >
                          {sendingCode ? '⏳' : codeResendCountdown > 0 ? `${codeResendCountdown}s` : '📧 Envoyer code'}
                        </button>
                      ) : (
                        <span className="px-4 py-3 bg-green-100 text-green-700 rounded-lg text-sm flex items-center">✓ Vérifié</span>
                      )}
                    </div>
                    {errors.email && <p className="text-red-600 text-sm mt-1">{errors.email}</p>}
                    {errors.verificationCode && <p className="text-red-600 text-sm mt-1 font-medium">⚠️ {errors.verificationCode}</p>}
                  </div>

                  {/* Email OTP Input */}
                  {codeSentMessage && !codeVerified && (
                    <div className="mb-4 bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <p className="text-sm text-blue-800 mb-3">📧 {codeSentMessage}</p>
                      <div className="flex gap-3">
                        <input
                          type="text"
                          placeholder="Code email à 6 chiffres"
                          value={verificationCode}
                          onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                          maxLength="6"
                          className={`flex-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 ${errors.verificationCode ? 'border-red-300 bg-red-50' : 'border-gray-300 focus:ring-teal-500'
                            }`}
                        />
                        <button
                          type="button"
                          onClick={handleVerifyCode}
                          disabled={verifyingCode || verificationCode.length !== 6}
                          className="px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
                        >
                          {verifyingCode ? 'Vérification...' : 'Vérifier'}
                        </button>
                      </div>
                      {errors.verificationCode && <p className="text-red-600 text-sm mt-2">{errors.verificationCode}</p>}
                    </div>
                  )}

                  <hr className="my-6 border-gray-200" />

                  {/* Phone Input */}
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">Téléphone Mobile (Optionnel)</label>
                    <div className="flex gap-2">
                      <input
                        type="tel"
                        value={selectedRole === 'student' ? formData.phone : formData.phone2}
                        onChange={(e) => setFormData({
                          ...formData,
                          [selectedRole === 'student' ? 'phone' : 'phone2']: e.target.value
                        })}
                        disabled={whatsappVerified}
                        className={`flex-1 px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 ${whatsappVerified ? 'bg-green-50 border-green-300' : errors.phone ? 'border-red-300' : 'border-gray-300'
                          }`}
                        placeholder="+216 XX XXX XXX"
                      />
                      {!whatsappVerified ? (
                        <button
                          type="button"
                          onClick={handleSendWhatsappOTP}
                          disabled={sendingWhatsappOTP || whatsappResendCountdown > 0}
                          className="px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-sm whitespace-nowrap"
                        >
                          {sendingWhatsappOTP ? '⏳' : whatsappResendCountdown > 0 ? `${whatsappResendCountdown}s` : '📱 Envoyer code'}
                        </button>
                      ) : (
                        <span className="px-4 py-3 bg-green-100 text-green-700 rounded-lg text-sm flex items-center">✓ Vérifié</span>
                      )}
                    </div>
                    {errors.phone && <p className="text-red-600 text-sm mt-1">{errors.phone}</p>}
                    {errors.whatsappOTP && <p className="text-red-600 text-sm mt-1 font-medium">⚠️ {errors.whatsappOTP}</p>}
                  </div>

                  {/* WhatsApp OTP Input */}
                  {whatsappSentMessage && !whatsappVerified && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                      <p className="text-sm text-green-800 mb-3">📱 {whatsappSentMessage}</p>
                      <div className="flex gap-3">
                        <input
                          type="text"
                          placeholder="Code WhatsApp à 6 chiffres"
                          value={whatsappOTP}
                          onChange={(e) => setWhatsappOTP(e.target.value.replace(/\D/g, '').slice(0, 6))}
                          maxLength="6"
                          className={`flex-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 ${errors.whatsappOTP ? 'border-red-300 bg-red-50' : 'border-gray-300 focus:ring-green-500'
                            }`}
                        />
                        <button
                          type="button"
                          onClick={handleVerifyWhatsappOTP}
                          disabled={verifyingWhatsappOTP || whatsappOTP.length !== 6}
                          className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
                        >
                          {verifyingWhatsappOTP ? 'Vérification...' : 'Vérifier'}
                        </button>
                      </div>
                      {errors.whatsappOTP && <p className="text-red-600 text-sm mt-2">{errors.whatsappOTP}</p>}
                    </div>
                  )}
                </div>

                {/* Verification Status */}
                <div className="flex gap-4">
                  <div className={`flex-1 p-4 rounded-lg border-2 ${codeVerified ? 'bg-green-50 border-green-300' : 'bg-gray-50 border-gray-200'}`}>
                    <div className="flex items-center gap-2">
                      <span className={`text-2xl ${codeVerified ? '' : 'opacity-50'}`}>{codeVerified ? '✅' : '📧'}</span>
                      <div>
                        <p className="font-medium text-gray-800">Email</p>
                        <p className={`text-sm ${codeVerified ? 'text-green-600' : 'text-gray-500'}`}>
                          {codeVerified ? 'Vérifié' : 'Non vérifié'}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className={`flex-1 p-4 rounded-lg border-2 ${whatsappVerified ? 'bg-green-50 border-green-300' : 'bg-gray-50 border-gray-200'}`}>
                    <div className="flex items-center gap-2">
                      <span className={`text-2xl ${whatsappVerified ? '' : 'opacity-50'}`}>{whatsappVerified ? '✅' : '📱'}</span>
                      <div>
                        <p className="font-medium text-gray-800">WhatsApp</p>
                        <p className={`text-sm ${whatsappVerified ? 'text-green-600' : 'text-gray-500'}`}>
                          {whatsappVerified ? 'Vérifié' : 'Non vérifié'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: Informations personnelles */}
            {currentStep === 2 && (
              <>
                {/* Photo Upload */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Photo {(selectedRole === 'company' || selectedRole === 'organisme') ? '(Logo)' : ''} *
                  </label>
                  <div className="flex items-center gap-4">
                    {formData.photo && (
                      <img
                        src={formData.photo}
                        alt="Preview"
                        className="w-20 h-20 rounded-lg object-cover border border-gray-200"
                      />
                    )}
                    <label className={`flex-1 px-4 py-3 border-2 border-dashed rounded-lg cursor-pointer transition-colors ${errors.photo ? 'border-red-300 bg-red-50' : 'border-gray-300 hover:border-teal-500'
                      }`}>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoChange}
                        className="hidden"
                      />
                      <span className="text-gray-600 hover:text-teal-600">
                        Cliquez pour télécharger une photo
                      </span>
                    </label>
                  </div>
                  {errors.photo && <p className="text-red-600 text-sm mt-1">{errors.photo}</p>}
                </div>

                {/* Name Fields */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Prénom *</label>
                    <input
                      type="text"
                      value={formData.firstName}
                      onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                      className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 ${errors.firstName ? 'border-red-300' : 'border-gray-300'
                        }`}
                      placeholder="John"
                    />
                    {errors.firstName && <p className="text-red-600 text-sm mt-1">{errors.firstName}</p>}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Nom *</label>
                    <input
                      type="text"
                      value={formData.lastName}
                      onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                      className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 ${errors.lastName ? 'border-red-300' : 'border-gray-300'
                        }`}
                      placeholder="Doe"
                    />
                    {errors.lastName && <p className="text-red-600 text-sm mt-1">{errors.lastName}</p>}
                  </div>
                </div>

                {/* CIN / Matricule Fiscale - Only for regular users, not company/organisme who use fiscalId block below */}
                {(selectedRole !== 'company' && selectedRole !== 'organisme') && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      CIN (Carte Nationale) (Optionnel)
                    </label>
                    <input
                      type="text"
                      maxLength="8"
                      value={formData.cin.toUpperCase()}
                      onChange={(e) => {
                        const value = e.target.value.toUpperCase().replace(/[^0-9A-Z]/g, '');
                        if (value.length <= 8) {
                          setFormData({ ...formData, cin: value });
                        }
                      }}
                      className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 ${errors.cin ? 'border-red-300' : 'border-gray-300'
                        }`}
                      placeholder="Numéro CIN"
                    />
                    {errors.cin && <p className="text-red-600 text-sm mt-1">{errors.cin}</p>}
                  </div>
                )}

                {/* Company/Organisme Fiscal ID */}
                {(selectedRole === 'company' || selectedRole === 'organisme') && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Matricule Fiscale (Optionnel)</label>
                    <input
                      type="text"
                      maxLength="8"
                      value={formData.fiscalId.toUpperCase()}
                      onChange={(e) => {
                        const value = e.target.value.toUpperCase().replace(/[^0-9A-Z]/g, '');
                        if (value.length <= 8) {
                          setFormData({ ...formData, fiscalId: value });
                        }
                      }}
                      className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 ${errors.fiscalId ? 'border-red-300' : 'border-gray-300'
                        }`}
                      placeholder="1234567R"
                    />
                    <p className="text-xs text-gray-500 mt-1">Format: 7 chiffres + 1 lettre (ex: 1234567R)</p>
                    {errors.fiscalId && <p className="text-red-600 text-sm mt-1">{errors.fiscalId}</p>}
                  </div>
                )}

                {/* Civilité */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">Civilité *</label>
                  <div className="flex gap-4">
                    {['Monsieur', 'Madame'].map((option) => (
                      <label key={option} className="flex items-center cursor-pointer">
                        <input
                          type="radio"
                          name="civilite"
                          value={option}
                          checked={formData.civilite === option}
                          onChange={(e) => setFormData({ ...formData, civilite: e.target.value })}
                          className="w-4 h-4 text-teal-600"
                        />
                        <span className="ml-2 text-gray-700">{option}</span>
                      </label>
                    ))}
                  </div>
                  {errors.civilite && <p className="text-red-600 text-sm mt-1">{errors.civilite}</p>}
                </div>

                {/* Address */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {(selectedRole === 'company' || selectedRole === 'organisme') ? "L'adresse du siège social" : "Adresse personnelle"}
                  </label>
                  <input
                    type="text"
                    value={formData.adresse}
                    onChange={(e) => setFormData({ ...formData, adresse: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder={selectedRole === 'company' ? "Adresse du siège social" : "Votre adresse"}
                  />
                </div>

                {/* Date of Birth */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {selectedRole === 'company' ? "Année de fondation" : "Date de naissance"}
                  </label>
                  <input
                    type={selectedRole === 'company' ? "text" : "date"}
                    value={formData.dateNaissance}
                    onChange={(e) => setFormData({ ...formData, dateNaissance: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder={(selectedRole === 'company' || selectedRole === 'organisme') ? "Ex: 2020" : ""}
                  />
                </div>

                {/* City */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {(selectedRole === 'company' || selectedRole === 'organisme') ? "Gouvernorat" : "Ville de résidence"} *
                  </label>
                  <select
                    value={formData.ville}
                    onChange={(e) => setFormData({ ...formData, ville: e.target.value })}
                    className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 ${errors.ville ? 'border-red-300' : 'border-gray-300'
                      }`}
                  >
                    <option value="">Sélectionner une ville</option>
                    {tunisianCities.map((city) => (
                      <option key={city} value={city}>
                        {city}
                      </option>
                    ))}
                  </select>
                  {errors.ville && <p className="text-red-600 text-sm mt-1">{errors.ville}</p>}
                </div>

                {/* Nationalité (Select) - Available for all roles */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Nationalité *</label>
                  <select
                    value={formData.nationality}
                    onChange={(e) => setFormData({ ...formData, nationality: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                  >
                    {countries.map((country) => (
                      <option key={country} value={country}>
                        {country}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Student-only fields */}
                {selectedRole === 'student' && (
                  <>
                    {/* Statut Social */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Statut Social *</label>
                      <select
                        value={formData.statutSocial}
                        onChange={(e) => setFormData({ ...formData, statutSocial: e.target.value })}
                        className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 ${errors.statutSocial ? 'border-red-300' : 'border-gray-300'
                          }`}
                      >
                        <option value="">Sélectionner un statut</option>
                        <option value="actif">Actif</option>
                        <option value="etudiant">Étudiant</option>
                        <option value="chomeur">Chômeur</option>
                        <option value="retraite">Retraité</option>
                      </select>
                      {errors.statutSocial && <p className="text-red-600 text-sm mt-1">{errors.statutSocial}</p>}
                    </div>

                    {/* Email */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Email *</label>
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 ${errors.email ? 'border-red-300' : 'border-gray-300'
                          }`}
                        placeholder="votre@email.com"
                      />
                      <p className="text-xs text-gray-500 mt-1">Un code de vérification sera envoyé à cet email</p>
                      {errors.email && <p className="text-red-600 text-sm mt-1">{errors.email}</p>}
                      {errors.verificationCode && <p className="text-red-600 text-sm mt-1 font-medium">⚠️ {errors.verificationCode}</p>}
                    </div>

                    {/* Phone */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Téléphone WhatsApp (Optionnel)</label>
                      <div className="flex gap-2">
                        <input
                          type="tel"
                          value={formData.phone}
                          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                          disabled={whatsappVerified}
                          className={`flex-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 ${whatsappVerified ? 'bg-green-50 border-green-300' : errors.phone ? 'border-red-300' : 'border-gray-300'
                            }`}
                          placeholder="+216 XX XXX XXX"
                        />
                        {!whatsappVerified && (
                          <button
                            type="button"
                            onClick={handleSendWhatsappOTP}
                            disabled={sendingWhatsappOTP || whatsappResendCountdown > 0 || !formData.phone}
                            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-sm whitespace-nowrap"
                          >
                            {sendingWhatsappOTP ? '⏳' : whatsappResendCountdown > 0 ? `${whatsappResendCountdown}s` : '📱 Vérifier'}
                          </button>
                        )}
                        {whatsappVerified && (
                          <span className="px-4 py-2 bg-green-100 text-green-700 rounded-lg text-sm flex items-center">✓ Vérifié</span>
                        )}
                      </div>
                      {errors.phone && <p className="text-red-600 text-sm mt-1">{errors.phone}</p>}
                      {errors.whatsappOTP && <p className="text-red-600 text-sm mt-1 font-medium">⚠️ {errors.whatsappOTP}</p>}
                      <p className="text-xs text-gray-500 mt-1">Un code OTP sera envoyé via WhatsApp</p>
                    </div>

                    {/* WhatsApp OTP Verification Section */}
                    {whatsappSentMessage && !whatsappVerified && (
                      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                        <p className="text-sm text-green-800 mb-3">📱 {whatsappSentMessage}</p>
                        <div className="flex gap-3">
                          <input
                            type="text"
                            placeholder="Entrez le code à 6 chiffres"
                            value={whatsappOTP}
                            onChange={(e) => setWhatsappOTP(e.target.value.replace(/\D/g, '').slice(0, 6))}
                            maxLength="6"
                            className={`flex-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 ${errors.whatsappOTP ? 'border-red-300 bg-red-50' : 'border-gray-300 focus:ring-green-500'
                              }`}
                          />
                          <button
                            type="button"
                            onClick={handleVerifyWhatsappOTP}
                            disabled={verifyingWhatsappOTP || whatsappOTP.length !== 6}
                            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
                          >
                            {verifyingWhatsappOTP ? 'Vérification...' : 'Vérifier'}
                          </button>
                        </div>
                        {errors.whatsappOTP && <p className="text-red-600 text-sm mt-2">{errors.whatsappOTP}</p>}
                      </div>
                    )}

                    {/* Véhiculé */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Véhiculé *</label>
                      <select
                        value={formData.vehicule}
                        onChange={(e) => setFormData({ ...formData, vehicule: e.target.value })}
                        className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 ${errors.vehicule ? 'border-red-300' : 'border-gray-300'
                          }`}
                      >
                        <option value="">Sélectionner</option>
                        <option value="oui">Oui</option>
                        <option value="non">Non</option>
                      </select>
                      {errors.vehicule && <p className="text-red-600 text-sm mt-1">{errors.vehicule}</p>}
                    </div>

                    {/* Email Verification Section */}
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                      <p className="text-sm text-blue-900 mb-4">
                        📧 Un code de vérification a été envoyé à <strong>{formData.email}</strong>.
                        Veuillez le saisir pour finaliser votre inscription.
                      </p>

                      <div className="flex gap-3 mb-3">
                        <input
                          type="text"
                          placeholder="Entrez le code à 6 chiffres"
                          value={verificationCode}
                          onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                          maxLength="6"
                          disabled={codeVerified}
                          className={`flex-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 ${codeVerified
                            ? 'bg-green-50 border-green-300 text-green-600'
                            : errors.verificationCode
                              ? 'border-red-300 bg-red-50'
                              : 'border-gray-300 focus:ring-teal-500'
                            }`}
                        />
                        <button
                          type="button"
                          onClick={handleVerifyCode}
                          disabled={codeVerified || verifyingCode || !verificationCode}
                          className={`px-4 py-2 rounded-lg font-medium transition-colors ${codeVerified
                            ? 'bg-green-100 text-green-700 cursor-default'
                            : 'bg-teal-600 text-white hover:bg-teal-700 disabled:bg-gray-300 disabled:cursor-not-allowed'
                            }`}
                        >
                          {verifyingCode ? 'Vérification...' : codeVerified ? '✓ Vérifié' : 'Vérifier'}
                        </button>
                      </div>

                      {errors.verificationCode && (
                        <p className="text-red-600 text-sm mb-3">{errors.verificationCode}</p>
                      )}

                      <button
                        type="button"
                        onClick={handleSendVerificationCode}
                        disabled={sendingCode || codeResendCountdown > 0}
                        className="text-sm text-teal-600 hover:text-teal-700 disabled:text-gray-400"
                      >
                        {sendingCode ? 'Envoi...' : codeResendCountdown > 0 ? `Renvoyer dans ${codeResendCountdown}s` : 'Renvoyer le code'}
                      </button>

                      {codeSentMessage && (
                        <p className="text-sm text-green-600 mt-2">{codeSentMessage}</p>
                      )}
                    </div>

                    {/* Password Fields for Student */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Mot de passe *</label>
                        <PasswordInput
                          value={formData.password}
                          onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                          className={`px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 ${errors.password ? 'border-red-300' : 'border-gray-300'
                            }`}
                          placeholder="Minimum 6 caractères"
                        />
                        {errors.password && <p className="text-red-600 text-sm mt-1">{errors.password}</p>}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Confirmer le mot de passe *</label>
                        <PasswordInput
                          value={formData.confirmPassword}
                          onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                          className={`px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 ${errors.confirmPassword ? 'border-red-300' : 'border-gray-300'
                            }`}
                          placeholder="Confirmez le mot de passe"
                        />
                        {errors.confirmPassword && <p className="text-red-600 text-sm mt-1">{errors.confirmPassword}</p>}
                      </div>
                    </div>

                    {/* Terms for Student */}
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        id="terms"
                        checked={termsAccepted}
                        onChange={(e) => setTermsAccepted(e.target.checked)}
                        className={`w-5 h-5 mt-1 rounded ${errors.terms ? 'border-red-300' : 'border-gray-300'}`}
                      />
                      <label htmlFor="terms" className="text-gray-700">
                        J'accepte les <Link to="/conditions-generales" target="_blank" className="font-semibold text-teal-600 hover:underline">Conditions Générales d'Utilisation</Link> *
                      </label>
                    </div>
                    {errors.terms && <p className="text-red-600 text-sm">{errors.terms}</p>}
                  </>
                )}
              </>
            )}

            {/* STEP 3: Informations professionnelles (Trainer/Company only) */}
            {currentStep === 3 && selectedRole !== 'student' && (
              <>
                {/* Statut Social / Statut Juridique */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {selectedRole === 'trainer' ? 'Statut Social *' : (selectedRole === 'company' || selectedRole === 'organisme') ? 'Statut Juridique *' : 'Statut *'}
                  </label>
                  <select
                    value={formData.statutSocial2}
                    onChange={(e) => setFormData({ ...formData, statutSocial2: e.target.value })}
                    className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 ${errors.statutSocial2 ? 'border-red-300' : 'border-gray-300'
                      }`}
                  >
                    <option value="">Sélectionner un statut</option>
                    {selectedRole === 'trainer' ? (
                      <>
                        <option value="independant">Indépendant</option>
                        <option value="societe">Société</option>
                        <option value="portage_salarial">Portage Salarial</option>
                        <option value="fonctionnaire">Fonctionnaire</option>
                        <option value="salarie">Salarié</option>
                        <option value="retraite">Retraité</option>
                        <option value="autre">Autre</option>
                      </>
                    ) : (
                      <>
                        <option value="sarl">SARL</option>
                        <option value="suarl">SUARL</option>
                        <option value="entreprise_individuelle">Entreprise Individuelle</option>
                        <option value="sa">SA</option>
                        <option value="association">Association</option>
                        <option value="cooperative">Coopérative</option>
                      </>
                    )}
                  </select>
                  {errors.statutSocial2 && <p className="text-red-600 text-sm mt-1">{errors.statutSocial2}</p>}
                </div>

                {/* Email */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Email *</label>
                  <input
                    type="email"
                    value={formData.email2}
                    onChange={(e) => setFormData({ ...formData, email2: e.target.value })}
                    className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 ${errors.email2 ? 'border-red-300' : 'border-gray-300'
                      }`}
                    placeholder="votre@email.com"
                  />
                  <p className="text-xs text-gray-500 mt-1">Un code de vérification sera envoyé à cet email</p>
                  {errors.email2 && <p className="text-red-600 text-sm mt-1">{errors.email2}</p>}
                  {errors.verificationCode && <p className="text-red-600 text-sm mt-1 font-medium">⚠️ {errors.verificationCode}</p>}
                </div>

                {/* Phone */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Téléphone WhatsApp (Optionnel)</label>
                  <div className="flex gap-2">
                    <input
                      type="tel"
                      value={formData.phone2}
                      onChange={(e) => setFormData({ ...formData, phone2: e.target.value })}
                      disabled={whatsappVerified}
                      className={`flex-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 ${whatsappVerified ? 'bg-green-50 border-green-300' : errors.phone2 ? 'border-red-300' : 'border-gray-300'
                        }`}
                      placeholder="+216 XX XXX XXX"
                    />
                    {!whatsappVerified && (
                      <button
                        type="button"
                        onClick={handleSendWhatsappOTP}
                        disabled={sendingWhatsappOTP || whatsappResendCountdown > 0 || !formData.phone2}
                        className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-sm whitespace-nowrap"
                      >
                        {sendingWhatsappOTP ? '⏳' : whatsappResendCountdown > 0 ? `${whatsappResendCountdown}s` : '📱 Vérifier'}
                      </button>
                    )}
                    {whatsappVerified && (
                      <span className="px-4 py-2 bg-green-100 text-green-700 rounded-lg text-sm flex items-center">✓ Vérifié</span>
                    )}
                  </div>
                  {errors.phone2 && <p className="text-red-600 text-sm mt-1">{errors.phone2}</p>}
                  {errors.whatsappOTP && <p className="text-red-600 text-sm mt-1 font-medium">⚠️ {errors.whatsappOTP}</p>}
                  <p className="text-xs text-gray-500 mt-1">Un code OTP sera envoyé via WhatsApp</p>
                </div>

                {/* WhatsApp OTP Verification Section */}
                {whatsappSentMessage && !whatsappVerified && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <p className="text-sm text-green-800 mb-3">📱 {whatsappSentMessage}</p>
                    <div className="flex gap-3">
                      <input
                        type="text"
                        placeholder="Entrez le code à 6 chiffres"
                        value={whatsappOTP}
                        onChange={(e) => setWhatsappOTP(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        maxLength="6"
                        className={`flex-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 ${errors.whatsappOTP ? 'border-red-300 bg-red-50' : 'border-gray-300 focus:ring-green-500'
                          }`}
                      />
                      <button
                        type="button"
                        onClick={handleVerifyWhatsappOTP}
                        disabled={verifyingWhatsappOTP || whatsappOTP.length !== 6}
                        className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
                      >
                        {verifyingWhatsappOTP ? 'Vérification...' : 'Vérifier'}
                      </button>
                    </div>
                    {errors.whatsappOTP && <p className="text-red-600 text-sm mt-2">{errors.whatsappOTP}</p>}
                  </div>
                )}

                {/* Website */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Site internet</label>
                  <input
                    type="url"
                    value={formData.siteInternet}
                    onChange={(e) => setFormData({ ...formData, siteInternet: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="https://votresite.com"
                  />
                </div>

                {/* Véhiculé - Hidden for companies and organismes */}
                {(selectedRole !== 'company' && selectedRole !== 'organisme') && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Véhiculé *</label>
                    <select
                      value={formData.vehicule2}
                      onChange={(e) => setFormData({ ...formData, vehicule2: e.target.value })}
                      className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 ${errors.vehicule2 ? 'border-red-300' : 'border-gray-300'
                        }`}
                    >
                      <option value="">Sélectionner</option>
                      <option value="oui">Oui</option>
                      <option value="non">Non</option>
                    </select>
                    {errors.vehicule2 && <p className="text-red-600 text-sm mt-1">{errors.vehicule2}</p>}
                  </div>
                )}
              </>
            )}

            {/* STEP 4: Compétences (Trainer/Company only) */}
            {currentStep === 4 && selectedRole !== 'student' && (
              <>
                {/* Domain */}
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Domaine *</label>
                  <select
                    value={formData.domaine}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFormData({ ...formData, domaine: val });
                      setShowCustomDomainInput(val === 'Autre');
                    }}
                    className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 ${errors.domaine ? 'border-red-300' : 'border-gray-300'
                      }`}
                  >
                    <option value="">Sélectionner un domaine</option>
                    {domains.map((domain) => (
                      <option key={domain} value={domain}>
                        {domain}
                      </option>
                    ))}
                  </select>
                  {errors.domaine && <p className="text-red-600 text-sm mt-1">{errors.domaine}</p>}
                </div>

                {/* Custom Domain Input */}
                {showCustomDomainInput && (
                  <div className="mb-6">
                    <label className="block text-sm font-medium text-gray-700 mb-2">Spécifiez votre domaine *</label>
                    <input
                      type="text"
                      value={customDomain}
                      onChange={(e) => setCustomDomain(e.target.value.substring(0, 255))}
                      maxLength="255"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                      placeholder="Entrez votre domaine de spécialité"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Ce domaine sera soumis à l'approbation de l'administrateur
                      <span className="ml-2">({customDomain.length}/255)</span>
                    </p>
                  </div>
                )}

                {/* Email Verification Section */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                  <p className="text-sm text-blue-900 mb-4">
                    📧 Un code de vérification a été envoyé à <strong>{formData.email2}</strong>.
                    Veuillez le saisir pour finaliser votre inscription.
                  </p>

                  <div className="flex gap-3 mb-3">
                    <input
                      type="text"
                      placeholder="Entrez le code à 6 chiffres"
                      value={verificationCode}
                      onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      maxLength="6"
                      disabled={codeVerified}
                      className={`flex-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 ${codeVerified
                        ? 'bg-green-50 border-green-300 text-green-600'
                        : errors.verificationCode
                          ? 'border-red-300 bg-red-50'
                          : 'border-gray-300 focus:ring-teal-500'
                        }`}
                    />
                    <button
                      type="button"
                      onClick={handleVerifyCode}
                      disabled={codeVerified || verifyingCode || !verificationCode}
                      className={`px-4 py-2 rounded-lg font-medium transition-colors ${codeVerified
                        ? 'bg-green-100 text-green-700 cursor-default'
                        : 'bg-teal-600 text-white hover:bg-teal-700 disabled:bg-gray-300 disabled:cursor-not-allowed'
                        }`}
                    >
                      {verifyingCode ? 'Vérification...' : codeVerified ? '✓ Vérifié' : 'Vérifier'}
                    </button>
                  </div>

                  {errors.verificationCode && (
                    <p className="text-red-600 text-sm mb-3">{errors.verificationCode}</p>
                  )}

                  <button
                    type="button"
                    onClick={handleSendVerificationCode}
                    disabled={sendingCode || codeResendCountdown > 0}
                    className="text-sm text-teal-600 hover:text-teal-700 disabled:text-gray-400"
                  >
                    {sendingCode ? 'Envoi...' : codeResendCountdown > 0 ? `Renvoyer dans ${codeResendCountdown}s` : 'Renvoyer le code'}
                  </button>

                  {codeSentMessage && (
                    <p className="text-sm text-green-600 mt-2">{codeSentMessage}</p>
                  )}
                </div>

                {/* Keywords */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Mots clés</label>
                  <input
                    type="text"
                    value={keywordInput}
                    onChange={(e) => setKeywordInput(e.target.value)}
                    onKeyPress={handleAddKeyword}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="Tapez un mot clé et appuyez sur Entrée"
                  />
                  <div className="mt-3 flex flex-wrap gap-2">
                    {keywords.map((keyword, index) => (
                      <div
                        key={index}
                        className="inline-flex items-center gap-2 bg-teal-100 text-teal-800 px-3 py-1 rounded-full"
                      >
                        <span>{keyword}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveKeyword(index)}
                          className="text-teal-600 hover:text-teal-900 font-bold"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Password Fields */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Mot de passe *</label>
                    <PasswordInput
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      className={`px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 ${errors.password ? 'border-red-300' : 'border-gray-300'
                        }`}
                      placeholder="Minimum 6 caractères"
                    />
                    {errors.password && <p className="text-red-600 text-sm mt-1">{errors.password}</p>}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Confirmer le mot de passe *</label>
                    <PasswordInput
                      value={formData.confirmPassword}
                      onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                      className={`px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 ${errors.confirmPassword ? 'border-red-300' : 'border-gray-300'
                        }`}
                      placeholder="Confirmez le mot de passe"
                    />
                    {errors.confirmPassword && <p className="text-red-600 text-sm mt-1">{errors.confirmPassword}</p>}
                  </div>
                </div>

                {/* Terms Checkbox */}
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    id="terms3"
                    checked={termsAccepted}
                    onChange={(e) => setTermsAccepted(e.target.checked)}
                    className={`w-5 h-5 mt-1 rounded ${errors.terms ? 'border-red-300' : 'border-gray-300'}`}
                  />
                  <label htmlFor="terms3" className="text-gray-700">
                    J'accepte les <Link to="/conditions-generales" target="_blank" className="font-semibold text-teal-600 hover:underline">Conditions Générales d'Utilisation</Link> *
                  </label>
                </div>
                {errors.terms && <p className="text-red-600 text-sm">{errors.terms}</p>}
              </>
            )}
          </form>
        </div>

        {/* Navigation Buttons */}
        <div className="flex gap-4 justify-between">
          {currentStep > 1 && (
            <button
              onClick={handlePrev}
              className="px-8 py-3 border-2 border-gray-300 text-gray-700 font-semibold rounded-lg hover:bg-gray-50 transition-colors"
            >
              Précédent
            </button>
          )}

          <div className={currentStep === 1 ? 'ml-auto' : ''}>
            {currentStep < getTotalSteps() ? (
              <button
                onClick={handleNext}
                disabled={checkingCIN}
                className="px-8 py-3 bg-teal-600 hover:bg-teal-700 disabled:bg-gray-400 text-white font-semibold rounded-lg transition-colors disabled:cursor-not-allowed"
              >
                {checkingCIN ? 'Vérification...' : 'Suivant'}
              </button>
            ) : (
              <button
                onClick={(e) => {
                  e.preventDefault();
                  handleSubmit(e);
                }}
                disabled={loading}
                className="px-8 py-3 bg-teal-600 hover:bg-teal-700 disabled:bg-gray-400 text-white font-semibold rounded-lg transition-colors"
              >
                {loading ? 'Inscription en cours...' : 'S\'inscrire'}
              </button>
            )}
          </div>
        </div>

        {/* Login Link */}
        <p className="mt-8 text-center text-gray-600">
          Déjà un compte?{' '}
          <Link to="/login" className="text-teal-600 hover:text-teal-700 font-semibold">
            Se connecter
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
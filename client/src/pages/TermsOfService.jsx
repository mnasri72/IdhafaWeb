import { FileText, AlertTriangle, CreditCard, Shield, Users, BookOpen, MessageCircle, Scale } from 'lucide-react';
import { Link } from 'react-router-dom';

const TermsOfService = () => {
    return (
        <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
            {/* Hero Section */}
            <section className="bg-gradient-to-br from-gray-800 via-gray-900 to-black text-white py-16">
                <div className="container mx-auto px-4">
                    <div className="max-w-4xl mx-auto text-center">
                        <div className="w-16 h-16 bg-white/10 rounded-xl flex items-center justify-center mx-auto mb-6">
                            <FileText className="w-8 h-8" />
                        </div>
                        <h1 className="text-3xl md:text-4xl font-bold mb-4">
                            Conditions Générales d'Utilisation
                        </h1>
                        <p className="text-gray-300">
                            Dernière mise à jour : 27 Décembre 2025
                        </p>
                    </div>
                </div>
            </section>

            {/* Content */}
            <section className="py-12 px-4">
                <div className="container mx-auto max-w-4xl">
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">

                        {/* Introduction */}
                        <div className="p-8 border-b border-gray-100">
                            <h2 className="text-2xl font-bold text-gray-900 mb-4">1. Introduction</h2>
                            <p className="text-gray-600 leading-relaxed mb-4">
                                Bienvenue sur AL-IDHAFA. Les présentes Conditions Générales d'Utilisation (CGU) régissent
                                l'utilisation de notre plateforme de formation professionnelle, accessible à l'adresse
                                <strong> idhafa.com</strong>.
                            </p>
                            <p className="text-gray-600 leading-relaxed">
                                En accédant à notre site ou en utilisant nos services, vous acceptez d'être lié par ces
                                conditions. Si vous n'acceptez pas ces conditions, veuillez ne pas utiliser notre plateforme.
                            </p>
                        </div>

                        {/* Définitions */}
                        <div className="p-8 border-b border-gray-100 bg-gray-50">
                            <h2 className="text-2xl font-bold text-gray-900 mb-4">2. Définitions</h2>
                            <ul className="space-y-3 text-gray-600">
                                <li><strong>"Plateforme"</strong> : désigne le site web AL-IDHAFA et tous ses services associés.</li>
                                <li><strong>"Utilisateur"</strong> : désigne toute personne accédant à la Plateforme.</li>
                                <li><strong>"Formation"</strong> : désigne les cours et programmes de formation proposés sur la Plateforme.</li>
                                <li><strong>"Formateur"</strong> : désigne les professionnels dispensant les formations.</li>
                                <li><strong>"Entreprise"</strong> : désigne les sociétés utilisant nos services de formation ou de recrutement.</li>
                            </ul>
                        </div>

                        {/* Services */}
                        <div className="p-8 border-b border-gray-100">
                            <div className="flex items-start gap-4 mb-4">
                                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                                    <BookOpen className="w-5 h-5 text-blue-600" />
                                </div>
                                <h2 className="text-2xl font-bold text-gray-900">3. Services Proposés</h2>
                            </div>
                            <p className="text-gray-600 leading-relaxed mb-4">
                                AL-IDHAFA propose les services suivants :
                            </p>
                            <ul className="space-y-2 text-gray-600 list-disc list-inside ml-4">
                                <li>Formations professionnelles en ligne et en présentiel</li>
                                <li>Mise en relation entre formateurs et entreprises</li>
                                <li>Publication et réponse aux appels d'offres de formation</li>
                                <li>Système de messagerie entre utilisateurs</li>
                                <li>Certificats de formation</li>
                                <li>Accompagnement professionnel personnalisé</li>
                            </ul>
                        </div>

                        {/* Inscription */}
                        <div className="p-8 border-b border-gray-100 bg-gray-50">
                            <div className="flex items-start gap-4 mb-4">
                                <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
                                    <Users className="w-5 h-5 text-green-600" />
                                </div>
                                <h2 className="text-2xl font-bold text-gray-900">4. Inscription et Compte Utilisateur</h2>
                            </div>
                            <p className="text-gray-600 leading-relaxed mb-4">
                                Pour accéder à certains services, vous devez créer un compte. Lors de l'inscription, vous vous engagez à :
                            </p>
                            <ul className="space-y-2 text-gray-600 list-disc list-inside ml-4 mb-4">
                                <li>Fournir des informations exactes, complètes et à jour</li>
                                <li>Maintenir la confidentialité de vos identifiants de connexion</li>
                                <li>Être responsable de toutes les activités effectuées depuis votre compte</li>
                                <li>Notifier immédiatement toute utilisation non autorisée de votre compte</li>
                            </ul>
                            <p className="text-gray-600 leading-relaxed">
                                AL-IDHAFA se réserve le droit de suspendre ou supprimer tout compte en cas de violation
                                de ces conditions ou d'activités frauduleuses.
                            </p>
                        </div>

                        {/* PAIEMENT ET REMBOURSEMENT - SECTION IMPORTANTE */}
                        <div className="p-8 border-b border-gray-100 bg-red-50">
                            <div className="flex items-start gap-4 mb-4">
                                <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center flex-shrink-0">
                                    <CreditCard className="w-5 h-5 text-red-600" />
                                </div>
                                <h2 className="text-2xl font-bold text-gray-900">5. Paiement et Politique de Remboursement</h2>
                            </div>

                            <h3 className="text-lg font-semibold text-gray-800 mb-3">5.1 Modalités de Paiement</h3>
                            <p className="text-gray-600 leading-relaxed mb-4">
                                Les paiements peuvent être effectués par carte bancaire ou par virement bancaire.
                                Pour les paiements par virement, votre inscription à la formation sera validée après
                                réception et vérification du paiement par notre équipe.
                            </p>

                            <h3 className="text-lg font-semibold text-gray-800 mb-3">5.2 Prix</h3>
                            <p className="text-gray-600 leading-relaxed mb-4">
                                Les prix affichés sur la Plateforme sont exprimés en Dinars Tunisiens (DT) et sont
                                susceptibles de modification sans préavis. Le prix applicable est celui affiché au
                                moment de la validation de la commande.
                            </p>

                            {/* IMPORTANT NO REFUND POLICY */}
                            <div className="bg-white border-2 border-red-300 rounded-xl p-6 mt-6">
                                <div className="flex items-center gap-3 mb-4">
                                    <AlertTriangle className="w-6 h-6 text-red-600" />
                                    <h3 className="text-lg font-bold text-red-700">5.3 Politique de Non-Remboursement</h3>
                                </div>
                                <div className="text-gray-700 leading-relaxed space-y-3">
                                    <p className="font-semibold text-red-700">
                                        ⚠️ IMPORTANT : Aucun remboursement ne sera effectué après le paiement d'une formation.
                                    </p>
                                    <p>
                                        En validant votre achat, vous reconnaissez et acceptez que :
                                    </p>
                                    <ul className="list-disc list-inside ml-4 space-y-2">
                                        <li>
                                            <strong>Toutes les ventes sont définitives</strong> : une fois le paiement effectué,
                                            aucune demande de remboursement ne sera acceptée, quelle que soit la raison invoquée.
                                        </li>
                                        <li>
                                            <strong>Accès immédiat</strong> : pour les formations en ligne, l'accès étant accordé
                                            immédiatement après validation du paiement, le droit de rétractation ne s'applique pas.
                                        </li>
                                        <li>
                                            <strong>Formations présentielles</strong> : en cas d'absence ou d'annulation de votre
                                            part après paiement, aucun remboursement ni report ne sera possible.
                                        </li>
                                        <li>
                                            <strong>Virements bancaires</strong> : les paiements par virement bancaire validés
                                            sont non remboursables.
                                        </li>
                                    </ul>
                                    <p className="text-sm text-gray-600 mt-4 italic">
                                        Nous vous encourageons à bien vérifier le contenu et les détails de la formation
                                        avant de procéder au paiement. En cas de doute, n'hésitez pas à nous contacter
                                        avant votre achat.
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Propriété intellectuelle */}
                        <div className="p-8 border-b border-gray-100">
                            <div className="flex items-start gap-4 mb-4">
                                <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center flex-shrink-0">
                                    <Shield className="w-5 h-5 text-purple-600" />
                                </div>
                                <h2 className="text-2xl font-bold text-gray-900">6. Propriété Intellectuelle</h2>
                            </div>
                            <p className="text-gray-600 leading-relaxed mb-4">
                                Tous les contenus présents sur la Plateforme (textes, images, vidéos, logos, formations, etc.)
                                sont protégés par les droits de propriété intellectuelle et appartiennent à AL-IDHAFA ou
                                à ses partenaires.
                            </p>
                            <p className="text-gray-600 leading-relaxed">
                                Toute reproduction, représentation, modification ou exploitation non autorisée de ces
                                contenus est strictement interdite et passible de poursuites judiciaires.
                            </p>
                        </div>

                        {/* Responsabilités */}
                        <div className="p-8 border-b border-gray-100 bg-gray-50">
                            <div className="flex items-start gap-4 mb-4">
                                <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center flex-shrink-0">
                                    <Scale className="w-5 h-5 text-orange-600" />
                                </div>
                                <h2 className="text-2xl font-bold text-gray-900">7. Responsabilités</h2>
                            </div>

                            <h3 className="text-lg font-semibold text-gray-800 mb-3">7.1 Responsabilité d'AL-IDHAFA</h3>
                            <p className="text-gray-600 leading-relaxed mb-4">
                                AL-IDHAFA s'efforce de fournir des services de qualité mais ne peut garantir :
                            </p>
                            <ul className="space-y-2 text-gray-600 list-disc list-inside ml-4 mb-6">
                                <li>L'absence d'interruption ou d'erreurs dans les services</li>
                                <li>Les résultats spécifiques suite aux formations suivies</li>
                                <li>La véracité des informations fournies par les formateurs ou entreprises</li>
                            </ul>

                            <h3 className="text-lg font-semibold text-gray-800 mb-3">7.2 Responsabilité des Utilisateurs</h3>
                            <p className="text-gray-600 leading-relaxed">
                                Les utilisateurs sont responsables de l'utilisation qu'ils font de la Plateforme et
                                s'engagent à ne pas l'utiliser à des fins illégales ou contraires aux présentes CGU.
                            </p>
                        </div>

                        {/* Communication */}
                        <div className="p-8 border-b border-gray-100">
                            <div className="flex items-start gap-4 mb-4">
                                <div className="w-10 h-10 bg-indigo-100 rounded-lg flex items-center justify-center flex-shrink-0">
                                    <MessageCircle className="w-5 h-5 text-indigo-600" />
                                </div>
                                <h2 className="text-2xl font-bold text-gray-900">8. Communication et Données Personnelles</h2>
                            </div>
                            <p className="text-gray-600 leading-relaxed mb-4">
                                En vous inscrivant sur notre Plateforme, vous acceptez de recevoir des communications
                                par email concernant :
                            </p>
                            <ul className="space-y-2 text-gray-600 list-disc list-inside ml-4 mb-4">
                                <li>Les confirmations de commande et informations relatives aux formations</li>
                                <li>Les notifications importantes concernant votre compte</li>
                                <li>Les newsletters et offres promotionnelles (avec possibilité de désinscription)</li>
                            </ul>
                            <p className="text-gray-600 leading-relaxed">
                                Vos données personnelles sont traitées conformément à notre politique de confidentialité
                                et à la législation tunisienne en vigueur.
                            </p>
                        </div>

                        {/* Modification des CGU */}
                        <div className="p-8 border-b border-gray-100 bg-gray-50">
                            <h2 className="text-2xl font-bold text-gray-900 mb-4">9. Modification des CGU</h2>
                            <p className="text-gray-600 leading-relaxed">
                                AL-IDHAFA se réserve le droit de modifier les présentes CGU à tout moment.
                                Les modifications entrent en vigueur dès leur publication sur la Plateforme.
                                L'utilisation continue de nos services après modification vaut acceptation des
                                nouvelles conditions.
                            </p>
                        </div>

                        {/* Droit applicable */}
                        <div className="p-8 border-b border-gray-100">
                            <h2 className="text-2xl font-bold text-gray-900 mb-4">10. Droit Applicable et Litiges</h2>
                            <p className="text-gray-600 leading-relaxed mb-4">
                                Les présentes CGU sont régies par le droit tunisien. En cas de litige, les parties
                                s'engagent à rechercher une solution amiable avant toute action judiciaire.
                            </p>
                            <p className="text-gray-600 leading-relaxed">
                                À défaut d'accord amiable, les tribunaux de Kasserine seront seuls compétents pour
                                connaître de tout litige relatif à l'interprétation ou l'exécution des présentes CGU.
                            </p>
                        </div>

                        {/* Contact */}
                        <div className="p-8 bg-blue-50">
                            <h2 className="text-2xl font-bold text-gray-900 mb-4">11. Contact</h2>
                            <p className="text-gray-600 leading-relaxed mb-4">
                                Pour toute question concernant ces Conditions Générales d'Utilisation,
                                vous pouvez nous contacter :
                            </p>
                            <div className="bg-white rounded-xl p-6 space-y-3">
                                <p className="text-gray-700">
                                    <strong>📍 Adresse :</strong> Avenue Habib Bourguiba, Kasserine 1200, Tunisie
                                </p>
                                <p className="text-gray-700">
                                    <strong>📧 Email :</strong> idhafa@idhafa.com
                                </p>
                                <p className="text-gray-700">
                                    <strong>📞 Téléphone :</strong> +216 40 40 99 66
                                </p>
                            </div>
                        </div>

                    </div>

                    {/* Back to Home */}
                    <div className="mt-8 text-center">
                        <Link
                            to="/"
                            className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 font-medium"
                        >
                            ← Retour à l'accueil
                        </Link>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default TermsOfService;

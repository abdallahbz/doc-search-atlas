declare const _default: {
    darkMode: ["class"];
    content: string[];
    theme: {
        extend: {
            colors: {
                border: string;
                muted: string;
                panel: string;
                foreground: string;
                accent: string;
                success: string;
                danger: string;
            };
            boxShadow: {
                soft: string;
            };
            animation: {
                'fade-in': string;
                'slide-up': string;
            };
            keyframes: {
                fadeIn: {
                    '0%': {
                        opacity: string;
                    };
                    '100%': {
                        opacity: string;
                    };
                };
                slideUp: {
                    '0%': {
                        opacity: string;
                        transform: string;
                    };
                    '100%': {
                        opacity: string;
                        transform: string;
                    };
                };
            };
        };
    };
    plugins: any[];
};
export default _default;

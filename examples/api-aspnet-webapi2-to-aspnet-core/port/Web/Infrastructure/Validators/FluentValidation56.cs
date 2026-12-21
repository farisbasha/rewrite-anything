// The part of FluentValidation 5.6.2 (Apache-2.0, github.com/FluentValidation/FluentValidation tag 5.6.2) the
// original's validators use, written out with 5.6.2's semantics and texts:
// - rules run in declaration order, a rule's validators in chain order, CascadeMode.Continue (every failing validator
//   of a rule adds a failure: PropertyRule.Validate);
// - WithMessage replaces the message of the last validator of the chain only;
// - default messages from Resources/Messages.resx with {PropertyName} = the property name split before each capital
//   letter (Internal/Extensions.cs SplitPascalCase: Regex.Replace(input, "([A-Z])", " $1").Trim());
// - ValidationFailure.PropertyName is the property name itself.
// Validator semantics (src/FluentValidation/Validators): NotEmpty fails on null, a null-or-white-space string and the
// type's default value; Length, Matches, EmailAddress, comparisons and InclusiveBetween pass a null value.

using System;
using System.Collections.Generic;
using System.Linq;
using System.Linq.Expressions;
using System.Text.RegularExpressions;

namespace HomeCinema.Web.Infrastructure.Validators
{
    public sealed class ValidationFailure
    {
        public ValidationFailure(string propertyName, string errorMessage) { PropertyName = propertyName; ErrorMessage = errorMessage; }
        public string PropertyName { get; }
        public string ErrorMessage { get; }
    }

    public sealed class ValidationResult
    {
        public ValidationResult(IList<ValidationFailure> errors) { Errors = errors; }
        public IList<ValidationFailure> Errors { get; }
        public bool IsValid => Errors.Count == 0;
    }

    public abstract class AbstractValidator<T>
    {
        readonly List<IRule> _rules = new List<IRule>();

        internal interface IRule { IEnumerable<ValidationFailure> Validate(T instance); }

        public RuleBuilder<TProperty> RuleFor<TProperty>(Expression<Func<T, TProperty>> expression)
        {
            var member = (MemberExpression)expression.Body;
            var rule = new Rule<TProperty>(member.Member.Name, expression.Compile());
            _rules.Add(rule);
            return new RuleBuilder<TProperty>(rule);
        }

        public ValidationResult Validate(T instance)
        {
            var failures = new List<ValidationFailure>();
            foreach (var rule in _rules) failures.AddRange(rule.Validate(instance));
            return new ValidationResult(failures);
        }

        internal sealed class Check<TProperty>
        {
            public Func<T, TProperty, bool> IsValid;
            public string DefaultMessage; // with {PropertyName}
            public string CustomMessage;
        }

        internal sealed class Rule<TProperty> : IRule
        {
            readonly string _name;
            readonly Func<T, TProperty> _get;
            public readonly List<Check<TProperty>> Checks = new List<Check<TProperty>>();

            public Rule(string name, Func<T, TProperty> get) { _name = name; _get = get; }

            public IEnumerable<ValidationFailure> Validate(T instance)
            {
                var value = _get(instance);
                foreach (var c in Checks)
                {
                    if (c.IsValid(instance, value)) continue;
                    string message = c.CustomMessage ?? c.DefaultMessage.Replace("{PropertyName}", SplitPascalCase(_name));
                    yield return new ValidationFailure(_name, message);
                }
            }
        }

        static string SplitPascalCase(string input) =>
            string.IsNullOrEmpty(input) ? input : Regex.Replace(input, "([A-Z])", " $1").Trim();

        // Messages.resx (5.6.2)
        const string NotEmptyError = "'{PropertyName}' should not be empty.";
        const string NotNullError = "'{PropertyName}' must not be empty.";
        const string LengthError = "'{PropertyName}' must be between {MinLength} and {MaxLength} characters. You entered {TotalLength} characters.";
        const string RegexError = "'{PropertyName}' is not in the correct format.";
        const string EmailError = "'{PropertyName}' is not a valid email address.";
        const string PredicateError = "The specified condition was not met for '{PropertyName}'.";

        // EmailValidator.cs (5.6.2), RegexOptions.IgnoreCase
        const string EmailExpression = @"^((([a-z]|\d|[!#\$%&'\*\+\-\/=\?\^_`{\|}~]|[\u00A0-\uD7FF\uF900-\uFDCF\uFDF0-\uFFEF])+(\.([a-z]|\d|[!#\$%&'\*\+\-\/=\?\^_`{\|}~]|[\u00A0-\uD7FF\uF900-\uFDCF\uFDF0-\uFFEF])+)*)|((\x22)((((\x20|\x09)*(\x0d\x0a))?(\x20|\x09)+)?(([\x01-\x08\x0b\x0c\x0e-\x1f\x7f]|\x21|[\x23-\x5b]|[\x5d-\x7e]|[\u00A0-\uD7FF\uF900-\uFDCF\uFDF0-\uFFEF])|(\\([\x01-\x09\x0b\x0c\x0d-\x7f]|[\u00A0-\uD7FF\uF900-\uFDCF\uFDF0-\uFFEF]))))*(((\x20|\x09)*(\x0d\x0a))?(\x20|\x09)+)?(\x22)))@((([a-z]|\d|[\u00A0-\uD7FF\uF900-\uFDCF\uFDF0-\uFFEF])|(([a-z]|\d|[\u00A0-\uD7FF\uF900-\uFDCF\uFDF0-\uFFEF])([a-z]|\d|-||_|~|[\u00A0-\uD7FF\uF900-\uFDCF\uFDF0-\uFFEF])*([a-z]|\d|[\u00A0-\uD7FF\uF900-\uFDCF\uFDF0-\uFFEF])))\.)+(([a-z]|[\u00A0-\uD7FF\uF900-\uFDCF\uFDF0-\uFFEF])+|(([a-z]|[\u00A0-\uD7FF\uF900-\uFDCF\uFDF0-\uFFEF])+([a-z]+|\d|-|\.{0,1}|_|~|[\u00A0-\uD7FF\uF900-\uFDCF\uFDF0-\uFFEF])?([a-z]|[\u00A0-\uD7FF\uF900-\uFDCF\uFDF0-\uFFEF])))$";
        static readonly Regex EmailRegex = new Regex(EmailExpression, RegexOptions.IgnoreCase);

        public sealed class RuleBuilder<TProperty>
        {
            readonly Rule<TProperty> _rule;
            internal RuleBuilder(Rule<TProperty> rule) { _rule = rule; }

            RuleBuilder<TProperty> Add(Func<T, TProperty, bool> isValid, string defaultMessage)
            {
                _rule.Checks.Add(new Check<TProperty> { IsValid = isValid, DefaultMessage = defaultMessage });
                return this;
            }

            public RuleBuilder<TProperty> WithMessage(string message)
            {
                _rule.Checks[_rule.Checks.Count - 1].CustomMessage = message;
                return this;
            }

            // NotEmptyValidator(default(TProperty))
            public RuleBuilder<TProperty> NotEmpty() => Add((x, v) =>
                !(v == null
                  || (v is string s && string.IsNullOrWhiteSpace(s))
                  || (!(v is string) && v is System.Collections.IEnumerable e && !e.Cast<object>().Any())
                  || Equals(v, default(TProperty))), NotEmptyError);

            public RuleBuilder<TProperty> NotNull() => Add((x, v) => v != null, NotNullError);

            // LengthValidator / ExactLengthValidator: a null value passes; length = value.ToString().Length
            public RuleBuilder<TProperty> Length(int min, int max) => Add((x, v) =>
            {
                if (v == null) return true;
                int length = v.ToString().Length;
                return !(length < min || (length > max && max != -1));
            }, LengthError);

            public RuleBuilder<TProperty> Length(int exactLength) => Length(exactLength, exactLength);

            public RuleBuilder<TProperty> Matches(string expression)
            {
                var regex = new Regex(expression);
                return Add((x, v) => v == null || regex.IsMatch((string)(object)v), RegexError);
            }

            public RuleBuilder<TProperty> EmailAddress() => Add((x, v) => v == null || EmailRegex.IsMatch((string)(object)v), EmailError);

            public RuleBuilder<TProperty> Must(Func<TProperty, bool> predicate) => Add((x, v) => predicate(v), PredicateError);

            // AbstractComparisonValidator: a null value passes; IComparable comparison
            public RuleBuilder<TProperty> GreaterThan(TProperty valueToCompare) =>
                Add((x, v) => v == null || ((IComparable)v).CompareTo(valueToCompare) > 0, "'{PropertyName}' must be greater than '" + valueToCompare + "'.");

            public RuleBuilder<TProperty> LessThan(TProperty valueToCompare) =>
                Add((x, v) => v == null || ((IComparable)v).CompareTo(valueToCompare) < 0, "'{PropertyName}' must be less than '" + valueToCompare + "'.");

            public RuleBuilder<TProperty> NotEqual(TProperty valueToCompare) =>
                Add((x, v) => !Equals(v, valueToCompare), "'{PropertyName}' should not be equal to '" + valueToCompare + "'.");

            // InclusiveBetweenValidator: a null value passes
            public RuleBuilder<TProperty> InclusiveBetween(TProperty from, TProperty to) =>
                Add((x, v) => v == null || (((IComparable)v).CompareTo(from) >= 0 && ((IComparable)v).CompareTo(to) <= 0),
                    "'{PropertyName}' must be between " + from + " and " + to + ". You entered " + "{Value}" + ".");
        }
    }
}

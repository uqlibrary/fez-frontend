import React from 'react';
import ScaleOfSignificanceListEditor, {
    ScaleOfSignificanceListEditor as UnconnectedEditor,
} from '../ScaleOfSignificanceListEditor';
import { render, WithReduxStore, fireEvent, within, setRichTextEditorValue } from 'test-utils';

const defaultProps = {
    className: 'testClass',
    searchKey: { value: 'rek_value', order: 'rek_order' },
    isValid: jest.fn(),
    canEdit: true,
    disabled: false,
    onChange: jest.fn(),
    formComponent: jest.fn(),
    inputField: jest.fn(),
    hideReorder: false,
    distinctOnly: false,
    errorText: '',
    scrollList: false,
    scrollListHeight: 250,
    listEditorId: 'test-list-editor',
    name: 'scaleofsignificancestatement',
    value: [
        {
            rek_order: 1,
            rek_value: {
                author: {
                    rek_author_id: 111,
                    rek_author_pid: 'UQ:11',
                    rek_author: 'Test, Tom',
                    rek_author_order: 1,
                },
                id: 922694,
                key: 0,
                value: { plainText: 'Missing', htmlText: 'Missing' },
            },
        },
    ],
    locale: {
        form: {
            locale: {
                significanceInputFieldLabel: 'NoLabel',
                addButtonLabel: 'Add item',
                editButtonLabel: 'Edit item',
            },
        },
    },
};

function setup(testProps = {}) {
    const props = {
        ...defaultProps,
        ...testProps,
    };
    return render(
        <WithReduxStore>
            <ScaleOfSignificanceListEditor {...props} />
        </WithReduxStore>,
    );
}

describe('ScaleOfSignificanceListEditor tests', () => {
    it('should render full component with a defined className', () => {
        const { container } = setup({ className: 'requiredField' });
        expect(container).toMatchSnapshot();
    });

    it('should render full component as disabled', () => {
        const { container } = setup({ disabled: true });
        expect(container).toMatchSnapshot();
    });

    it('should render input value as itemList', () => {
        const { container } = setup({
            name: 'test',
            value: [
                {
                    rek_value: 'test 1',
                },
                {
                    rek_value: 'test 2',
                },
            ],
            searchKey: {
                order: 'rek_order',
                value: 'rek_value',
            },
        });
        expect(container).toMatchSnapshot();
    });

    it('should render input value as itemList for List', () => {
        const { container } = setup({
            name: 'test',
            value: [
                {
                    rek_value: 'test 1',
                },
                {
                    rek_value: 'test 2',
                },
            ],
            searchKey: {
                order: 'rek_order',
                value: 'rek_value',
            },
        });
        expect(container).toMatchSnapshot();
    });

    it('should process incomplete props without error', () => {
        const { container } = setup({
            name: 'test',
            value: undefined,
        });
        expect(container).toMatchSnapshot();
    });

    it('should render edit form', () => {
        const { container, getByTestId } = setup();
        fireEvent.click(getByTestId('test-list-editor-list-row-0-edit'));
        expect(container).toMatchSnapshot();
    });

    it('should update an object item in the list', async () => {
        const { container, getByTestId, getByRole } = setup();
        expect(within(getByTestId('test-list-editor-list-row-0')).queryByText('Major')).not.toBeInTheDocument();

        fireEvent.click(getByTestId('test-list-editor-list-row-0-edit'));
        fireEvent.mouseDown(getByTestId('rek-significance-select'));
        fireEvent.click(getByRole('option', { name: 'Major' }));
        await setRichTextEditorValue('rek-creator-contribution-statement', 'test');
        fireEvent.click(getByTestId('rek-significance-add'));

        expect(within(getByTestId('test-list-editor-list-row-0')).queryByText('Major')).toBeInTheDocument();
        expect(container).toMatchSnapshot();
    });

    it('should delete all items from a list', () => {
        const { getByTestId } = setup();
        fireEvent.click(getByTestId('delete-all-test-list-editor'));
        fireEvent.click(getByTestId('confirm-test-list-editor-delete-all'));
        expect(getByTestId('scale-item-0')).toHaveTextContent('Missing');
    });

    it('should move up an item', () => {
        const { getByTestId } = setup({
            name: 'test',
            value: [
                {
                    rek_value: {
                        author: {
                            rek_author_id: 111,
                            rek_author: 'Test, Author 1',
                            rek_author_order: 1,
                        },
                        value: { plainText: 'Minor', htmlText: 'Minor' },
                    },
                },
                {
                    rek_value: {
                        author: {
                            rek_author_id: 222,
                            rek_author: 'Test, Author 2',
                            rek_author_order: 2,
                        },
                        value: { plainText: 'Major', htmlText: 'Major' },
                    },
                },
            ],
            searchKey: {
                order: 'rek_order',
                value: 'rek_value',
            },
        });
        expect(getByTestId('test-list-editor-list-row-0')).toHaveTextContent(/Author 1/);
        expect(getByTestId('test-list-editor-list-row-1')).toHaveTextContent(/Author 2/);
        fireEvent.click(getByTestId('test-list-editor-list-row-1-move-up'));
        expect(getByTestId('test-list-editor-list-row-0')).toHaveTextContent(/Author 1/);
        expect(getByTestId('test-list-editor-list-row-1')).toHaveTextContent(/Author 2/);
    });

    it('should move down an item', () => {
        const { getByTestId } = setup({
            name: 'test',
            value: [
                {
                    rek_value: {
                        author: {
                            rek_author_id: 111,
                            rek_author: 'Test, Author 1',
                            rek_author_order: 1,
                        },
                        value: { plainText: 'Minor', htmlText: 'Minor' },
                    },
                },
                {
                    rek_value: {
                        author: {
                            rek_author_id: 222,
                            rek_author: 'Test, Author 2',
                            rek_author_order: 2,
                        },
                        value: { plainText: 'Major', htmlText: 'Major' },
                    },
                },
            ],
            searchKey: {
                order: 'rek_order',
                value: 'rek_value',
            },
        });
        expect(getByTestId('test-list-editor-list-row-0')).toHaveTextContent(/Author 1/);
        expect(getByTestId('test-list-editor-list-row-1')).toHaveTextContent(/Author 2/);
        fireEvent.click(getByTestId('test-list-editor-list-row-0-move-down'));
        expect(getByTestId('test-list-editor-list-row-0')).toHaveTextContent(/Author 1/);
        expect(getByTestId('test-list-editor-list-row-1')).toHaveTextContent(/Author 2/);
    });

    describe('scale of significance from props', () => {
        const sos = (name, order) => ({
            id: order,
            key: 1,
            value: { plainText: 'Statement', htmlText: 'Statement' },
            author: { rek_author: name, rek_author_order: order },
        });
        const renderUnconnected = props => (
            <UnconnectedEditor
                {...defaultProps}
                name="test"
                value={undefined}
                actions={{ updateAdminScaleSignificance: jest.fn() }}
                {...props}
            />
        );

        it('replaces the list when the scaleOfSignificance prop changes and notifies onChange and the reducer', () => {
            const onChange = jest.fn();
            const actions = { updateAdminScaleSignificance: jest.fn() };
            const props = { onChange, actions, scaleOfSignificance: [] };
            const { rerender, getByTestId, queryByTestId } = render(renderUnconnected(props));
            expect(queryByTestId('test-list-editor-list-row-0')).not.toBeInTheDocument();
            expect(onChange).not.toHaveBeenCalled();
            expect(actions.updateAdminScaleSignificance).not.toHaveBeenCalled();

            const updated = [sos('Author 1', 0), sos('Author 2', 1)];
            rerender(renderUnconnected({ ...props, scaleOfSignificance: updated }));

            expect(getByTestId('test-list-editor-list-row-0')).toHaveTextContent(/Author 1/);
            expect(getByTestId('test-list-editor-list-row-1')).toHaveTextContent(/Author 2/);
            expect(onChange).toHaveBeenCalledTimes(1);
            expect(onChange).toHaveBeenCalledWith([
                { rek_value: updated[0], rek_order: 1 },
                { rek_value: updated[1], rek_order: 2 },
            ]);
            expect(actions.updateAdminScaleSignificance).toHaveBeenCalledTimes(1);
            expect(actions.updateAdminScaleSignificance).toHaveBeenCalledWith(updated);
        });

        it('does nothing when an unrelated prop changes', () => {
            const onChange = jest.fn();
            const actions = { updateAdminScaleSignificance: jest.fn() };
            const props = { onChange, actions, scaleOfSignificance: [sos('Author 1', 0)] };
            const { rerender } = render(renderUnconnected(props));

            rerender(renderUnconnected({ ...props, disabled: true, scaleOfSignificance: [sos('Author 1', 0)] }));
            expect(onChange).not.toHaveBeenCalled();
            expect(actions.updateAdminScaleSignificance).not.toHaveBeenCalled();
        });
    });
});
